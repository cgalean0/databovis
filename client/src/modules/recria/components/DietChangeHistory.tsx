import { formatDateTime, kgLabel } from "../domain/pens.ts";
import type { DietChange } from "../domain/types.ts";
import { ALERT } from "./formStyles";
import { useStaffName } from "../hooks/useStaffName";

interface DietChangeHistoryProps {
  changes: DietChange[];
  loading: boolean;
  error: string | null;
}

/** Ration changes of a pen: previous value, new value, who, when and why (R-07). */
export default function DietChangeHistory({ changes, loading, error }: DietChangeHistoryProps) {
  const nameOf = useStaffName();
  if (loading) return <p className="text-sm text-muted-foreground">Cargando cambios…</p>;
  if (error) return <p role="alert" className={ALERT}>{error}</p>;
  if (changes.length === 0) {
    return <p className="text-sm text-muted-foreground">Este corral todavía no tiene cambios de dieta.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">Historial de cambios de dieta del corral</caption>
        <thead className="bg-muted/50 text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Fecha</th>
            <th scope="col" className="px-3 py-2 font-medium">Antes</th>
            <th scope="col" className="px-3 py-2 font-medium">Después</th>
            <th scope="col" className="px-3 py-2 font-medium">Motivo</th>
            <th scope="col" className="px-3 py-2 font-medium">Quién</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((c) => (
            <tr key={c.id} className="border-t border-border">
              <td className="whitespace-nowrap px-3 py-2">{formatDateTime(c.changedAt)}</td>
              <td className="px-3 py-2">
                {c.fromDietName == null ? "Sin dieta" : `${c.fromDietName} · ${kgLabel(c.fromKg)}`}
              </td>
              <td className="px-3 py-2">{`${c.toDietName} · ${kgLabel(c.toKg)}`}</td>
              <td className="px-3 py-2">{c.reason ?? "—"}</td>
              <td className="px-3 py-2">{nameOf(c.changedBy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
