import { useMemo, useState } from "react";
import { ChevronDown, Minus, Plus, Send, ShoppingCart, Trash2, XCircle } from "lucide-react";
import type { Usuario } from "../../../types/ternero";
import { PharmacyProvider, usePharmacy } from "../hooks/PharmacyProvider";
import AreaStockPanel from "../components/AreaStockPanel";
import { pharmacyRepository } from "../repository";
import {
  AREA_LABELS,
  presentationLabel,
  type Area,
  type Order,
  type Product,
} from "../domain/types";
import { formatDateTime } from "../utils/format";
import {
  dangerButtonClass,
  EmptyState,
  ErrorText,
  FormDialog,
  inputClass,
  ConfirmDialog,
  OrderStatusBadge,
  OrderTimeline,
  primaryButtonClass,
  SearchInput,
  SegmentedControl,
  useSubmit,
} from "../components/common";

interface VetPharmacyOrdersProps {
  user: Pick<Usuario, "email" | "nombre" | "rol" | "areas">;
  /** The area panel this pharmacy view lives in; the vet orders only for it (spec 021 S5). */
  defaultArea: Area;
  /** Rows per page of the area's stock and movements (feature 026 S12: 5 in Guachera). */
  stockPageSize?: number;
}

/** Vet-facing pharmacy, scoped to one area: its stock, a cart that orders for it, and its orders. */
export default function VetPharmacyOrders({ user, defaultArea, stockPageSize }: VetPharmacyOrdersProps) {
  return (
    <PharmacyProvider repository={pharmacyRepository} user={user}>
      {(user.areas as readonly string[]).includes(defaultArea) ? (
        <VetPharmacyOrdersContent defaultArea={defaultArea} areas={[defaultArea]} stockPageSize={stockPageSize} />
      ) : (
        <p role="alert" className="text-sm text-muted-foreground">
          Solo podés pedir medicamentos para las áreas que tenés a cargo.
        </p>
      )}
    </PharmacyProvider>
  );
}

type Cart = Record<string, number>;

type AreaTab = "stock" | "pedir" | "pedidos";
const ACTIVE_STATUSES = ["PENDIENTE", "EN_PREPARACION", "LISTO_PARA_RETIRAR"];

function VetPharmacyOrdersContent({
  defaultArea,
  areas,
  stockPageSize,
}: {
  defaultArea: Area;
  areas: readonly Area[];
  stockPageSize?: number;
}) {
  const { state, loadError } = usePharmacy();
  const [area, setArea] = useState<Area>(defaultArea);
  const [tab, setTab] = useState<AreaTab>("stock");
  // One cart per area, held here so switching area or tab never loses it.
  const [carts, setCarts] = useState<Partial<Record<Area, Cart>>>({});
  const [notesByArea, setNotesByArea] = useState<Partial<Record<Area, string>>>({});
  const cart = carts[area] ?? {};
  const cartUnits = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const setCart = (update: Cart | ((current: Cart) => Cart)) =>
    setCarts((all) => ({ ...all, [area]: typeof update === "function" ? update(all[area] ?? {}) : update }));
  const setNotes = (notes: string) => setNotesByArea((all) => ({ ...all, [area]: notes }));
  const areaOrders = useMemo(
    () => [...(state?.orders ?? [])].filter((o) => o.area === area).reverse(),
    [state, area],
  );
  const activeCount = areaOrders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length;

  if (loadError) return <p className="text-sm text-destructive">No se pudieron cargar los datos de farmacia: {loadError}</p>;
  if (!state) return <p className="text-sm text-muted-foreground">Cargando…</p>;

  return (
    <div className="max-w-6xl space-y-4">
      <div>
        <p className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Farmacia</p>
        <h1 className="font-serif text-2xl text-foreground text-balance">Medicamentos de {AREA_LABELS[area]}</h1>
      </div>
      <div className={areas.length > 1 ? "space-y-1.5" : "hidden"}>
        <p id="pharmacy-area-label" className="text-xs font-semibold text-foreground">
          Área
        </p>
        <div role="group" aria-labelledby="pharmacy-area-label" className="flex flex-wrap gap-1.5">
          {areas.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={area === a}
              onClick={() => setArea(a)}
              className={`tap-target shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
                area === a ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {AREA_LABELS[a]}
              {Object.keys(carts[a] ?? {}).length > 0 && (
                <>
                  <span aria-hidden="true" className="ml-1.5 inline-block size-2 rounded-full bg-amber-500 align-middle" />
                  <span className="sr-only"> (carrito con productos)</span>
                </>
              )}
            </button>
          ))}
        </div>
      </div>
      <SegmentedControl
        label={`Secciones de ${AREA_LABELS[area]}`}
        stretch
        value={tab}
        options={[
          { id: "stock", label: "Stock" },
          { id: "pedir", label: cartUnits ? `Pedir (${cartUnits})` : "Pedir" },
          { id: "pedidos", label: activeCount ? `Pedidos (${activeCount})` : "Pedidos" },
        ]}
        onChange={setTab}
      />
      {tab === "stock" && <AreaStockPanel area={area} onOrder={() => setTab("pedir")} pageSize={stockPageSize} />}
      {tab === "pedir" && (
        <NewOrder
          key={area}
          area={area}
          cart={cart}
          setCart={setCart}
          notes={notesByArea[area] ?? ""}
          setNotes={setNotes}
          onSent={() => setTab("pedidos")}
        />
      )}
      {tab === "pedidos" && <AreaOrders area={area} orders={areaOrders} />}
    </div>
  );
}

// ----------------------------------------------------------------- new order

interface NewOrderProps {
  area: Area;
  cart: Cart;
  setCart: (update: Cart | ((current: Cart) => Cart)) => void;
  notes: string;
  setNotes: (notes: string) => void;
  onSent: () => void;
}

function NewOrder({ area, cart, setCart, notes, setNotes, onSent }: NewOrderProps) {
  const { state, run, announce } = usePharmacy();
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const { busy, error, errorField, submit } = useSubmit();

  const products = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state?.products ?? [])
      .filter((p) => p.active)
      .filter((p) => !q || [p.name, p.activeIngredient].some((f) => f.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [state, query]);

  const setQty = (productId: string, qty: number) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[productId];
      else next[productId] = qty;
      return next;
    });

  const cartLines = Object.entries(cart)
    .map(([productId, quantity]) => ({ product: state?.products.find((p) => p.id === productId), quantity }))
    .filter((l): l is { product: Product; quantity: number } => Boolean(l.product));
  const units = cartLines.reduce((sum, l) => sum + l.quantity, 0);

  const send = async () => {
    const order = await submit(() =>
      run((repo, actor) =>
        repo.createOrder({ area, notes, items: cartLines.map((l) => ({ productId: l.product.id, quantity: l.quantity })) }, actor),
      ),
    );
    if (order) {
      setCart({});
      setNotes("");
      setCartOpen(false);
      onSent();
      announce(`Pedido ${order.number} enviado a la farmacia.`);
    }
  };

  const cartBody = (
    <CartBody
      lines={cartLines}
      area={area}
      notes={notes}
      onNotes={setNotes}
      onQty={setQty}
    />
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="space-y-3 min-w-0">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar medicamento o principio activo…" />
        {products.length === 0 ? (
          <EmptyState>No hay medicamentos que coincidan.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {products.map((p) => (
              <li key={p.id} className="flex items-center gap-3 bg-card border border-border rounded-xl px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {presentationLabel(p)} · {p.activeIngredient}
                  </p>
                  <p className={`text-[11px] font-semibold ${p.stock > 0 ? "text-emerald-700" : "text-red-700"}`}>
                    {p.stock > 0 ? `Disponible en farmacia: ${p.stock}` : "Sin stock en farmacia"}
                  </p>
                </div>
                <QtyStepper name={p.name} value={cart[p.id] ?? 0} onChange={(qty) => setQty(p.id, qty)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Desktop cart panel */}
      <aside className="hidden lg:block">
        <div className="sticky top-0 bg-card border border-border rounded-xl p-4 space-y-4">
          <h2 className="flex items-center gap-2 font-semibold text-foreground">
            <ShoppingCart size={18} aria-hidden="true" /> Carrito
          </h2>
          {cartBody}
          <ErrorText message={error} />
          <button type="button" className={`${primaryButtonClass} w-full`} disabled={busy || cartLines.length === 0} onClick={send}>
            <Send size={16} aria-hidden="true" /> {busy ? "Enviando…" : "Enviar pedido"}
          </button>
        </div>
      </aside>

      {/* Mobile / tablet cart bar above the vet bottom navigation */}
      {cartLines.length > 0 && (
        <div
          className="fixed inset-x-0 z-30 px-3 pb-2 lg:hidden"
          style={{ bottom: "calc(var(--vet-bottom-nav-height, 60px) + env(safe-area-inset-bottom, 0px))" }}
        >
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="tap-target flex w-full items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg"
          >
            <span className="flex min-w-0 items-center gap-2">
              <ShoppingCart size={18} aria-hidden="true" className="shrink-0" />
              <span className="truncate">
                {cartLines.length} {cartLines.length === 1 ? "producto" : "productos"} · {units} u.
              </span>
            </span>
            <span className="shrink-0 whitespace-nowrap">Ver y enviar</span>
          </button>
        </div>
      )}
      {cartOpen && (
        <FormDialog
          open
          onOpenChange={setCartOpen}
          title="Carrito"
          description={`Revisá el pedido para ${AREA_LABELS[area]} y envialo a la farmacia.`}
          error={error}
          errorField={errorField}
          busy={busy}
          submitLabel="Enviar pedido"
          onSubmit={send}
        >
          {cartBody}
        </FormDialog>
      )}
    </div>
  );
}

function QtyStepper({ name, value, onChange }: { name: string; value: number; onChange: (qty: number) => void }) {
  const button =
    "tap-target grid size-9 place-items-center rounded-lg border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40";
  if (value === 0) {
    return (
      <button
        type="button"
        aria-label={`Agregar ${name}`}
        className="tap-target inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted"
        onClick={() => onChange(1)}
      >
        <Plus size={15} aria-hidden="true" /> Agregar
      </button>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-1.5" role="group" aria-label={`Cantidad de ${name}`}>
      <button type="button" aria-label={`Quitar uno de ${name}`} className={button} onClick={() => onChange(value - 1)}>
        <Minus size={15} aria-hidden="true" />
      </button>
      <span className="w-8 text-center font-mono font-bold" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label={`Sumar uno de ${name}`} className={button} onClick={() => onChange(value + 1)}>
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

function CartBody({
  lines,
  area,
  notes,
  onNotes,
  onQty,
}: {
  lines: { product: Product; quantity: number }[];
  area: Area;
  notes: string;
  onNotes: (notes: string) => void;
  onQty: (productId: string, qty: number) => void;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm">
        <span className="text-xs font-semibold text-muted-foreground">Área destino</span>{" "}
        <span className="font-semibold text-foreground">{AREA_LABELS[area]}</span>
      </p>

      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">Agregá medicamentos desde la lista.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="flex flex-wrap items-center justify-end gap-2 px-3 py-2">
              <div className="min-w-0 basis-full">
                <p className="text-sm font-medium text-foreground">{product.name}</p>
                <p className="text-[11px] text-muted-foreground">{presentationLabel(product)}</p>
              </div>
              <QtyStepper name={product.name} value={quantity} onChange={(qty) => onQty(product.id, qty)} />
              <button
                type="button"
                aria-label={`Quitar ${product.name} del carrito`}
                className="tap-target rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                onClick={() => onQty(product.id, 0)}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-foreground">Observaciones (opcional)</span>
        <textarea name="order-notes" rows={2} className={inputClass} value={notes} onChange={(e) => onNotes(e.target.value)} placeholder="Ej.: para tratamiento de jaulas 12 a 15…" />
      </label>
    </div>
  );
}

// ------------------------------------------------------------------ my orders

function AreaOrders({ area, orders }: { area: Area; orders: Order[] }) {
  if (orders.length === 0) return <EmptyState>Todavía no hay pedidos para {AREA_LABELS[area]}.</EmptyState>;
  return (
    <ul className="space-y-3 max-w-3xl">
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
    </ul>
  );
}

function OrderCard({ order }: { order: Order }) {
  const { run, announce, actor } = usePharmacy();
  const mine = order.requestedBy.id === actor.id;
  const { busy, error, submit } = useSubmit();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const delivered = order.items.some((i) => i.deliveredQty !== null);

  const cancel = async () => {
    const done = await submit(() => run((repo, actor) => repo.cancelOrder(order.id, actor)));
    if (done) {
      setConfirmingCancel(false);
      announce(`Pedido ${order.number} cancelado.`);
    }
  };

  return (
    <li className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-sm font-bold text-foreground" translate="no">{order.number}</p>
          <p className="text-xs text-muted-foreground">
            {mine ? "Pedido por vos" : order.requestedBy.name} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {order.status === "LISTO_PARA_RETIRAR" && (
        <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800">
          Tu pedido está listo. Pasá a retirarlo por la farmacia.
        </p>
      )}
      {order.status === "RECHAZADO" && order.rejectionReason && (
        <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">
          Rechazado: {order.rejectionReason}
        </p>
      )}

      <ul className="divide-y divide-border border-y border-border text-sm">
        {order.items.map((item) => (
          <li key={item.productId} className="flex items-center justify-between gap-3 py-1.5">
            <span className="min-w-0">
              <span className="text-foreground">{item.productName}</span>{" "}
              <span className="text-xs text-muted-foreground">{item.presentation}</span>
            </span>
            <span className="shrink-0 font-mono text-sm">
              {delivered ? (
                <span className={item.deliveredQty! < item.requestedQty ? "text-amber-700 font-bold" : "font-bold"}>
                  {item.deliveredQty} / {item.requestedQty}
                </span>
              ) : (
                <span className="font-bold">{item.requestedQty}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {delivered && order.items.some((i) => i.deliveredQty! < i.requestedQty) && (
        <p className="text-xs text-amber-700">Entrega parcial: entregado / pedido.</p>
      )}
      {order.notes && <p className="text-xs text-muted-foreground">Obs.: {order.notes}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="tap-target inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
          aria-expanded={showHistory}
          onClick={() => setShowHistory((v) => !v)}
        >
          <ChevronDown size={14} aria-hidden="true" className={showHistory ? "rotate-180 transition-transform" : "transition-transform"} /> Historial
        </button>
        {order.status === "PENDIENTE" && mine && (
          <button type="button" className={`${dangerButtonClass} ml-auto`} disabled={busy} onClick={() => setConfirmingCancel(true)}>
            <XCircle size={15} aria-hidden="true" /> Cancelar pedido
          </button>
        )}
      </div>
      {showHistory && <OrderTimeline order={order} />}
      {!confirmingCancel && <ErrorText message={error} />}
      {confirmingCancel && (
        <ConfirmDialog
          title={`¿Cancelar el pedido ${order.number}?`}
          description="La farmacia deja de verlo en su bandeja. Para pedir lo mismo vas a tener que armar un pedido nuevo."
          confirmLabel="Cancelar pedido"
          tone="danger"
          busy={busy}
          error={error}
          onClose={() => setConfirmingCancel(false)}
          onConfirm={cancel}
        />
      )}
    </li>
  );
}
