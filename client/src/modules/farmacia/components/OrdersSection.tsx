import { useMemo, useState } from "react";
import { ChevronDown, PackageCheck, PlayCircle, Truck, XCircle } from "lucide-react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { allowedTransitions } from "../domain/rules";
import { AREA_LABELS, AREAS, type Area, type Order, type OrderStatus } from "../domain/types";
import { formatDateTime } from "../utils/format";
import {
  dangerButtonClass,
  EmptyState,
  ErrorText,
  Field,
  FormDialog,
  inputClass,
  compactInputClass,
  ConfirmDialog,
  OrderStatusBadge,
  OrderTimeline,
  parseIntInput,
  primaryButtonClass,
  SegmentedControl,
  useSubmit,
} from "./common";

type Bucket = "por-preparar" | "listos" | "historial";

const BUCKETS: { id: Bucket; label: string; statuses: OrderStatus[] }[] = [
  { id: "por-preparar", label: "Por preparar", statuses: ["PENDIENTE", "EN_PREPARACION"] },
  { id: "listos", label: "Listos para retirar", statuses: ["LISTO_PARA_RETIRAR"] },
  { id: "historial", label: "Historial", statuses: ["RETIRADO", "CANCELADO", "RECHAZADO"] },
];

export default function OrdersSection() {
  const { state } = usePharmacy();
  const [bucket, setBucket] = useState<Bucket>("por-preparar");
  const [area, setArea] = useState<Area | "">("");

  const orders = state?.orders ?? [];
  const countFor = (b: Bucket) => orders.filter((o) => BUCKETS.find((x) => x.id === b)!.statuses.includes(o.status)).length;
  const visible = useMemo(() => {
    const statuses = BUCKETS.find((b) => b.id === bucket)!.statuses;
    const list = orders.filter((o) => statuses.includes(o.status)).filter((o) => !area || o.area === area);
    // Work queues oldest first; history newest first.
    return bucket === "historial" ? [...list].reverse() : list;
  }, [orders, bucket, area]);

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label="Bandeja de pedidos"
          value={bucket}
          options={BUCKETS.map((b) => ({ id: b.id, label: b.label, count: countFor(b.id) }))}
          onChange={setBucket}
        />
        <select aria-label="Filtrar por área" className={`${compactInputClass} sm:ml-auto`} value={area} onChange={(e) => setArea(e.target.value as Area | "")}>
          <option value="">Todas las áreas</option>
          {AREAS.map((a) => (
            <option key={a} value={a}>
              {AREA_LABELS[a]}
            </option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <EmptyState>No hay pedidos en esta bandeja.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {visible.map((order) => (
            <PharmacyOrderCard key={order.id} order={order} />
          ))}
        </ul>
      )}
    </div>
  );
}

function PharmacyOrderCard({ order }: { order: Order }) {
  const { state, actor, run, announce } = usePharmacy();
  const { busy, error, submit } = useSubmit();
  const [preparing, setPreparing] = useState(false);
  const [confirmingPickup, setConfirmingPickup] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const allowed = allowedTransitions(order, actor);
  const stockOf = (productId: string) => state?.products.find((p) => p.id === productId)?.stock ?? 0;
  const delivered = order.items.some((i) => i.deliveredQty !== null);

  return (
    <li className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-sm font-bold text-foreground">
            <span translate="no">{order.number}</span> <span className="font-sans font-semibold">· {AREA_LABELS[order.area]}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {order.requestedBy.name} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <ul className="divide-y divide-border border-y border-border text-sm">
        {order.items.map((item) => {
          const stock = stockOf(item.productId);
          const short = !delivered && stock < item.requestedQty;
          return (
            <li key={item.productId} className="flex items-center justify-between gap-3 py-1.5">
              <span className="min-w-0">
                <span className="text-foreground">{item.productName}</span>{" "}
                <span className="text-xs text-muted-foreground">{item.presentation}</span>
                {short && (
                  <span className="block text-[11px] font-semibold text-amber-700">Stock en farmacia: {stock}</span>
                )}
              </span>
              <span className="shrink-0 font-mono font-bold">
                {delivered ? `${item.deliveredQty} / ${item.requestedQty}` : item.requestedQty}
              </span>
            </li>
          );
        })}
      </ul>
      {order.notes && <p className="text-xs text-muted-foreground">Obs.: {order.notes}</p>}
      {order.rejectionReason && <p className="text-xs text-red-700">Motivo de rechazo: {order.rejectionReason}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="tap-target inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground mr-auto"
          aria-expanded={showHistory}
          onClick={() => setShowHistory((v) => !v)}
        >
          <ChevronDown size={14} aria-hidden="true" className={showHistory ? "rotate-180 transition-transform" : "transition-transform"} /> Historial
        </button>
        {allowed.includes("RECHAZADO") && (
          <button type="button" className={dangerButtonClass} disabled={busy} onClick={() => setRejecting(true)}>
            <XCircle size={15} aria-hidden="true" /> Rechazar
          </button>
        )}
        {allowed.includes("EN_PREPARACION") && (
          <button
            type="button"
            className={primaryButtonClass}
            disabled={busy}
            onClick={async () => {
              const done = await submit(() => run((repo, a) => repo.startPreparation(order.id, a)));
              if (done) announce(`Pedido ${order.number} en preparación.`);
            }}
          >
            <PlayCircle size={15} aria-hidden="true" /> Empezar a preparar
          </button>
        )}
        {allowed.includes("LISTO_PARA_RETIRAR") && (
          <button type="button" className={primaryButtonClass} disabled={busy} onClick={() => setPreparing(true)}>
            <PackageCheck size={15} aria-hidden="true" /> Marcar listo
          </button>
        )}
        {allowed.includes("RETIRADO") && (
          <button
            type="button"
            className={primaryButtonClass}
            disabled={busy}
            onClick={() => setConfirmingPickup(true)}
          >
            <Truck size={15} aria-hidden="true" /> Marcar retirado
          </button>
        )}
      </div>
      {showHistory && <OrderTimeline order={order} />}
      <ErrorText message={error} />

      {confirmingPickup && (
        <ConfirmDialog
          title={`¿Marcar ${order.number} como retirado?`}
          description={`Confirmá que ${order.requestedBy.name} retiró el pedido para ${AREA_LABELS[order.area]}. El pedido queda cerrado y no se puede deshacer.`}
          confirmLabel="Confirmar retiro"
          busy={busy}
          error={error}
          onClose={() => setConfirmingPickup(false)}
          onConfirm={async () => {
            const done = await submit(() => run((repo, a) => repo.markPickedUp(order.id, a)));
            if (done) {
              setConfirmingPickup(false);
              announce(`Pedido ${order.number} marcado como retirado.`);
            }
          }}
        />
      )}
      {preparing && <ReadyDialog order={order} stockOf={stockOf} onClose={() => setPreparing(false)} />}
      {rejecting && <RejectDialog order={order} onClose={() => setRejecting(false)} />}
    </li>
  );
}

function ReadyDialog({ order, stockOf, onClose }: { order: Order; stockOf: (id: string) => number; onClose: () => void }) {
  const { run, announce } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  // Prefill with what can actually be delivered.
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(order.items.map((i) => [i.productId, String(Math.min(i.requestedQty, stockOf(i.productId)))])),
  );

  const onSubmit = async () => {
    const delivered = order.items.map((i) => ({ productId: i.productId, quantity: parseIntInput(quantities[i.productId] ?? "") }));
    const saved = await submit(() => run((repo, actor) => repo.markReady(order.id, delivered, actor)));
    if (saved) {
      onClose();
      announce(`Pedido ${order.number} listo para retirar.`);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Marcar listo · ${order.number}`}
      description="Cargá lo que se entrega de cada producto. Se descuenta del stock al confirmar."
      error={error}
      errorField={errorField}
      busy={busy}
      submitLabel="Confirmar entrega"
      onSubmit={onSubmit}
    >
      <ul className="space-y-3">
        {order.items.map((item) => {
          const id = `ready-${item.productId}`;
          return (
            <li key={item.productId}>
              <Field
                label={`${item.productName} · ${item.presentation}`}
                htmlFor={id}
                name={`delivered.${item.productId}`}
                hint={`Pedido: ${item.requestedQty} · Stock en farmacia: ${stockOf(item.productId)}`}
              >
                <input
                  id={id}
                  name={id}
                  type="number"
                  min={0}
                  max={item.requestedQty}
                  step={1}
                  inputMode="numeric"
                  className={inputClass}
                  value={quantities[item.productId] ?? ""}
                  onChange={(e) => setQuantities((q) => ({ ...q, [item.productId]: e.target.value }))}
                />
              </Field>
            </li>
          );
        })}
      </ul>
    </FormDialog>
  );
}

function RejectDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const { run, announce } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  const [reason, setReason] = useState("");

  const onSubmit = async () => {
    const saved = await submit(() => run((repo, actor) => repo.rejectOrder(order.id, reason, actor)));
    if (saved) {
      onClose();
      announce(`Pedido ${order.number} rechazado.`);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Rechazar ${order.number}`}
      description="El veterinario verá el motivo en sus pedidos."
      error={error}
      errorField={errorField}
      busy={busy}
      submitLabel="Rechazar pedido"
      onSubmit={onSubmit}
    >
      <Field label="Motivo" htmlFor="reject-reason" name="reason">
        <textarea id="reject-reason" name="reject-reason" rows={3} placeholder="Ej.: sin stock hasta el próximo ingreso…" className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <p className="text-xs text-muted-foreground">
        No se descuenta stock: el pedido todavía no salió del estante.
      </p>
    </FormDialog>
  );
}
