import { useMemo, useState } from "react";
import { ClipboardCheck, PackageMinus, ShoppingCart } from "lucide-react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { areaMovementsOf, areaStockOf, listAreaStock } from "../domain/rules";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import {
  AREA_LABELS,
  AREA_MOVEMENT_TYPE_LABELS,
  presentationLabel,
  type Area,
  type AreaMovement,
  type Product,
} from "../domain/types";
import { formatDateTime } from "../utils/format";
import { EmptyState, Field, FormDialog, inputClass, parseIntInput, SearchInput, secondaryButtonClass, useSubmit } from "./common";

const RECENT_MOVEMENTS = 10;

interface AreaStockPanelProps {
  area: Area;
  /** Pharmacy view: no consumption or adjustment actions. */
  readOnly?: boolean;
  /** Shown in the empty state so the vet can jump to the order tab. */
  onOrder?: () => void;
  /** Rows per page for the stock and the movements; without it, all stock and the last 10 movements. */
  pageSize?: number;
}

/** Stock an area holds plus its latest movements. */
export default function AreaStockPanel({ area, readOnly, onOrder, pageSize }: AreaStockPanelProps) {
  const { state } = usePharmacy();
  const [query, setQuery] = useState("");
  const [consuming, setConsuming] = useState<Product | null>(null);
  const [adjusting, setAdjusting] = useState<Product | null>(null);

  const rows = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    return listAreaStock(state, area).filter(
      ({ product }) => !q || [product.name, product.activeIngredient].some((f) => f.toLowerCase().includes(q)),
    );
  }, [state, area, query]);
  const hasStock = state ? listAreaStock(state, area).length > 0 : false;
  const movements = useMemo(() => {
    const all = areaMovementsOf(state?.areaMovements ?? [], area);
    return pageSize ? all : all.slice(0, RECENT_MOVEMENTS);
  }, [state, area, pageSize]);
  // Feature 026 S12: with a page size both lists go by pages (5 in Guachera).
  const stockPage = usePagination(rows, pageSize ?? Math.max(1, rows.length));
  const movesPage = usePagination(movements, pageSize ?? Math.max(1, movements.length));

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-labelledby={`area-stock-${area}`} className="min-w-0 space-y-3">
        <h2 id={`area-stock-${area}`} className="font-semibold text-sm text-foreground text-balance">
          Stock en {AREA_LABELS[area]}
        </h2>
        {!hasStock ? (
          <EmptyState>
            <p>{AREA_LABELS[area]} todavía no tiene medicamentos. El stock se carga cuando se retira un pedido de la farmacia.</p>
            {onOrder && (
              <button type="button" className={`${secondaryButtonClass} mt-3`} onClick={onOrder}>
                <ShoppingCart size={15} aria-hidden="true" /> Hacer un pedido
              </button>
            )}
          </EmptyState>
        ) : (
          <>
            <SearchInput value={query} onChange={setQuery} placeholder="Buscar en el stock del área…" />
            {rows.length === 0 ? (
              <EmptyState>No hay medicamentos que coincidan.</EmptyState>
            ) : (
              <>
              <ul className="space-y-2">
                {stockPage.items.map(({ product, quantity }) => (
                  <li key={product.id} className="flex flex-wrap items-center gap-3 bg-card border border-border rounded-xl px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {presentationLabel(product)} · {product.activeIngredient}
                      </p>
                    </div>
                    <p className="shrink-0 text-right">
                      <span className="block font-mono text-lg font-bold text-foreground tabular-nums">{quantity}</span>
                      <span className="block text-[11px] text-muted-foreground">en el área</span>
                    </p>
                    {!readOnly && (
                      <div className="flex basis-full justify-end gap-2 sm:basis-auto">
                        <button
                          type="button"
                          aria-label={`Registrar consumo de ${product.name}`}
                          className={secondaryButtonClass}
                          onClick={() => setConsuming(product)}
                        >
                          <PackageMinus size={15} aria-hidden="true" /> Consumo
                        </button>
                        <button
                          type="button"
                          aria-label={`Ajustar stock de ${product.name}`}
                          className={secondaryButtonClass}
                          onClick={() => setAdjusting(product)}
                        >
                          <ClipboardCheck size={15} aria-hidden="true" /> Ajustar
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <Pagination page={stockPage} onPageChange={stockPage.setPage} label={`stock de ${AREA_LABELS[area]}`} />
              </>
            )}
          </>
        )}
      </section>

      <section aria-labelledby={`area-moves-${area}`} className="space-y-3">
        <h2 id={`area-moves-${area}`} className="font-semibold text-sm text-foreground text-balance">
          Últimos movimientos
        </h2>
        {movements.length === 0 ? (
          <EmptyState>Sin movimientos todavía.</EmptyState>
        ) : (
          <>
            <ol className="divide-y divide-border rounded-xl border border-border bg-card">
              {movesPage.items.map((m) => (
                <AreaMovementRow key={m.id} movement={m} />
              ))}
            </ol>
            <Pagination page={movesPage} onPageChange={movesPage.setPage} label="últimos movimientos" />
          </>
        )}
      </section>

      {consuming && <ConsumptionDialog area={area} product={consuming} onClose={() => setConsuming(null)} />}
      {adjusting && <AdjustAreaDialog area={area} product={adjusting} onClose={() => setAdjusting(null)} />}
    </div>
  );
}

function AreaMovementRow({ movement: m }: { movement: AreaMovement }) {
  const positive = m.quantity > 0;
  return (
    <li className="px-3 py-2 text-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate font-medium text-foreground">{m.productName}</span>
        <span className={`shrink-0 font-mono font-bold tabular-nums ${positive ? "text-emerald-700" : "text-red-700"}`}>
          {positive ? `+${m.quantity}` : m.quantity}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        {AREA_MOVEMENT_TYPE_LABELS[m.type]}
        {m.reference && (
          <>
            {" "}
            · <span translate="no">{m.reference.label}</span>
          </>
        )}{" "}
        · {m.actor.name} · {formatDateTime(m.createdAt)}
      </p>
      {m.reason && <p className="text-xs text-muted-foreground break-words">{m.reason}</p>}
    </li>
  );
}

function ConsumptionDialog({ area, product, onClose }: { area: Area; product: Product; onClose: () => void }) {
  const { state, run, announce } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const available = state ? areaStockOf(state, area, product.id) : 0;

  const save = async () => {
    const qty = parseIntInput(quantity);
    const saved = await submit(() =>
      run((repo, actor) => repo.registerAreaConsumption({ area, productId: product.id, quantity: qty, note }, actor)),
    );
    if (saved) {
      onClose();
      announce(`Consumo de ${qty} ${product.name} registrado en ${AREA_LABELS[area]}.`);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Registrar consumo · ${product.name}`}
      description={`${presentationLabel(product)}. Disponible en ${AREA_LABELS[area]}: ${available}.`}
      error={error}
      errorField={errorField}
      busy={busy}
      submitLabel="Registrar consumo"
      onSubmit={save}
    >
      <Field label="Cantidad usada" htmlFor="consume-qty" name="quantity">
        <input
          id="consume-qty"
          name="consume-qty"
          type="number"
          inputMode="numeric"
          min={1}
          max={available}
          step={1}
          className={inputClass}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
      </Field>
      <Field label="Nota (opcional)" htmlFor="consume-note">
        <input
          id="consume-note"
          name="consume-note"
          className={inputClass}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ej.: vaca 2381, retención de placenta…"
        />
      </Field>
    </FormDialog>
  );
}

function AdjustAreaDialog({ area, product, onClose }: { area: Area; product: Product; onClose: () => void }) {
  const { state, run, announce } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  const current = state ? areaStockOf(state, area, product.id) : 0;
  const [counted, setCounted] = useState(String(current));
  const [reason, setReason] = useState("");

  const save = async () => {
    const newStock = parseIntInput(counted);
    const saved = await submit(() =>
      run((repo, actor) => repo.adjustAreaStock({ area, productId: product.id, newStock, reason }, actor)),
    );
    if (saved) {
      onClose();
      announce(`Stock de ${product.name} en ${AREA_LABELS[area]} ajustado a ${newStock}.`);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Ajustar stock · ${product.name}`}
      description={`Stock actual en ${AREA_LABELS[area]}: ${current}. Cargá lo que contaste.`}
      error={error}
      errorField={errorField}
      busy={busy}
      submitLabel="Guardar ajuste"
      onSubmit={save}
    >
      <Field label="Stock contado" htmlFor="area-adj-stock" name="newStock">
        <input
          id="area-adj-stock"
          name="area-adj-stock"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          className={inputClass}
          value={counted}
          onChange={(e) => setCounted(e.target.value)}
        />
      </Field>
      <Field label="Motivo" htmlFor="area-adj-reason" name="reason">
        <input
          id="area-adj-reason"
          name="area-adj-reason"
          className={inputClass}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Ej.: conteo físico, frasco roto…"
        />
      </Field>
    </FormDialog>
  );
}
