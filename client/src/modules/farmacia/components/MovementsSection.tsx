import { useEffect, useMemo, useState } from "react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { AREA_LABELS, AREAS, MOVEMENT_TYPE_LABELS, type Area, type MovementType, type StockMovement } from "../domain/types";
import { formatDateTime } from "../utils/format";
import { EmptyState, compactInputClass, SearchInput } from "./common";

const TYPES: MovementType[] = ["INGRESO", "EGRESO_PEDIDO", "AJUSTE"];
const PAGE_SIZE = 50;

function detail(m: StockMovement): string {
  if (m.type === "INGRESO") return `Remito/Factura ${m.reference?.label ?? ""}`;
  if (m.type === "EGRESO_PEDIDO") return [m.reference?.label, m.area && AREA_LABELS[m.area]].filter(Boolean).join(" · ");
  return m.reason ?? "";
}

function Quantity({ value }: { value: number }) {
  return (
    <span className={`font-mono font-bold ${value > 0 ? "text-emerald-700" : "text-red-700"}`}>
      {value > 0 ? `+${value}` : value}
    </span>
  );
}

export default function MovementsSection() {
  const { state } = usePharmacy();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<MovementType | "">("");
  const [area, setArea] = useState<Area | "">("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  useEffect(() => setLimit(PAGE_SIZE), [query, type, area]);

  const movements = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...(state?.movements ?? [])]
      .reverse()
      .filter((m) => !type || m.type === type)
      .filter((m) => !area || m.area === area)
      .filter((m) => !q || m.productName.toLowerCase().includes(q) || m.actor.name.toLowerCase().includes(q));
  }, [state, query, type, area]);

  const shown = movements.slice(0, limit);

  return (
    <div className="space-y-4 max-w-6xl">
      <div className="flex flex-wrap gap-2">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar producto o usuario…" />
        <select aria-label="Filtrar por tipo" className={`${compactInputClass}`} value={type} onChange={(e) => setType(e.target.value as MovementType | "")}>
          <option value="">Todos los tipos</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {MOVEMENT_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select aria-label="Filtrar por área" className={`${compactInputClass}`} value={area} onChange={(e) => setArea(e.target.value as Area | "")}>
          <option value="">Todas las áreas</option>
          {AREAS.map((a) => (
            <option key={a} value={a}>
              {AREA_LABELS[a]}
            </option>
          ))}
        </select>
      </div>

      {movements.length === 0 ? (
        <EmptyState>No hay movimientos que coincidan.</EmptyState>
      ) : (
        <>
          <div className="hidden md:block bg-card border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Fecha</th>
                  <th className="px-4 py-2.5 font-semibold">Producto</th>
                  <th className="px-4 py-2.5 font-semibold">Tipo</th>
                  <th className="px-4 py-2.5 font-semibold">Detalle</th>
                  <th className="px-4 py-2.5 font-semibold hidden lg:table-cell">Usuario</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Cantidad</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(m.createdAt)}</td>
                    <td className="px-4 py-2.5 font-medium text-foreground">{m.productName}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{MOVEMENT_TYPE_LABELS[m.type]}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{detail(m)}</td>
                    <td className="px-4 py-2.5 text-muted-foreground hidden lg:table-cell">{m.actor.name}</td>
                    <td className="px-4 py-2.5 text-right">
                      <Quantity value={m.quantity} />
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{m.stockAfter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="md:hidden space-y-2">
            {shown.map((m) => (
              <li key={m.id} className="bg-card border border-border rounded-xl p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{m.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {MOVEMENT_TYPE_LABELS[m.type]} · {detail(m)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {m.actor.name} · {formatDateTime(m.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <Quantity value={m.quantity} />
                    <p className="text-[11px] text-muted-foreground">stock {m.stockAfter}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Mostrando {shown.length} de {movements.length} movimientos
            </span>
            {shown.length < movements.length && (
              <button
                type="button"
                className="tap-target rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-semibold text-foreground hover:bg-muted"
                onClick={() => setLimit((l) => l + PAGE_SIZE)}
              >
                Ver {Math.min(PAGE_SIZE, movements.length - shown.length)} más
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
