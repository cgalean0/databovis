import { AlertTriangle, ClipboardList, PackageCheck, Pill } from "lucide-react";
import { computeShortages } from "../domain/shortages";
import { AREA_LABELS, MOVEMENT_TYPE_LABELS, presentationLabel, type PharmacyState } from "../domain/types";
import { formatDateTime } from "../utils/format";
import type { FarmaciaSection } from "../views/FarmaciaDashboard";

interface PharmacySummaryProps {
  state: PharmacyState;
  onNavigate: (section: FarmaciaSection) => void;
}

export default function PharmacySummary({ state, onNavigate }: PharmacySummaryProps) {
  const shortages = computeShortages(state.products);
  const pending = state.orders.filter((o) => o.status === "PENDIENTE" || o.status === "EN_PREPARACION").length;
  const ready = state.orders.filter((o) => o.status === "LISTO_PARA_RETIRAR").length;
  const activeProducts = state.products.filter((p) => p.active).length;
  const recent = [...state.movements].reverse().slice(0, 6);

  const kpis = [
    { label: "Pedidos por preparar", value: pending, icon: ClipboardList, section: "pedidos" as const, tone: "text-amber-700" },
    { label: "Listos para retirar", value: ready, icon: PackageCheck, section: "pedidos" as const, tone: "text-emerald-700" },
    { label: "Productos bajo mínimo", value: shortages.length, icon: AlertTriangle, section: "faltantes" as const, tone: "text-red-700" },
    { label: "Productos activos", value: activeProducts, icon: Pill, section: "productos" as const, tone: "text-foreground" },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(({ label, value, icon: Icon, section, tone }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(section)}
            className="bg-card border border-border rounded-xl p-4 text-left hover:border-primary/40 transition-colors"
          >
            <Icon size={18} aria-hidden="true" className={tone} />
            <p className={`mt-2 font-mono text-2xl font-bold ${tone}`}>{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="bg-card border border-border rounded-xl overflow-hidden">
          <header className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="font-semibold text-sm text-foreground text-balance">Bajo stock mínimo</h2>
            <button type="button" onClick={() => onNavigate("faltantes")} className="text-xs font-semibold text-primary hover:underline">
              Generar documento
            </button>
          </header>
          {shortages.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">No hay faltantes.</p>
          ) : (
            <ul className="divide-y divide-border">
              {shortages.map(({ product, suggestedQty }) => (
                <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{product.name}</p>
                    <p className="text-xs text-muted-foreground">{presentationLabel(product)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-red-700">
                      {product.stock} / {product.minStock}
                    </p>
                    <p className="text-[11px] text-muted-foreground">faltan {suggestedQty}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-card border border-border rounded-xl overflow-hidden">
          <header className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="font-semibold text-sm text-foreground text-balance">Últimos movimientos</h2>
            <button type="button" onClick={() => onNavigate("movimientos")} className="text-xs font-semibold text-primary hover:underline">
              Ver todos
            </button>
          </header>
          <ul className="divide-y divide-border">
            {recent.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{m.productName}</p>
                  <p className="text-xs text-muted-foreground">
                    {MOVEMENT_TYPE_LABELS[m.type]}
                    {m.area ? ` · ${AREA_LABELS[m.area]}` : ""} · {formatDateTime(m.createdAt)}
                  </p>
                </div>
                <span className={`font-mono text-sm font-bold ${m.quantity > 0 ? "text-emerald-700" : "text-red-700"}`}>
                  {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
