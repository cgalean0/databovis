import { formatDateTime, readingLabel } from "../domain/pens.ts";
import type { Reading } from "../domain/types.ts";
import { ALERT } from "./formStyles";
import { useStaffName } from "../hooks/useStaffName";

interface ReadingHistoryProps {
  readings: Reading[];
  loading: boolean;
  error: string | null;
}

/** Readings of a pen, newest first as served. */
export default function ReadingHistory({ readings, loading, error }: ReadingHistoryProps) {
  const nameOf = useStaffName();
  if (loading) return <p className="text-sm text-muted-foreground">Cargando lecturas…</p>;
  if (error) return <p role="alert" className={ALERT}>{error}</p>;
  if (readings.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay lecturas en este corral.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">Historial de lecturas del corral</caption>
        <thead className="bg-muted/50 text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Fecha</th>
            <th scope="col" className="px-3 py-2 font-medium">Lectura</th>
            <th scope="col" className="px-3 py-2 font-medium">Observación</th>
            <th scope="col" className="px-3 py-2 font-medium">Quién</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="whitespace-nowrap px-3 py-2">{formatDateTime(r.recordedAt)}</td>
              <td className="whitespace-nowrap px-3 py-2">
                {r.score} · {readingLabel(r.score)}
              </td>
              <td className="px-3 py-2">{r.note ?? "—"}</td>
              <td className="px-3 py-2">{nameOf(r.recordedBy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
