import { dailyGainLabel, formatIsoDate, weightLabel } from "../domain/rules.ts";
import type { Weighing } from "../domain/types.ts";

interface WeighingHistoryProps {
  weighings: Weighing[];
  loading: boolean;
  error: string | null;
}

/** Weighing history, newest first; the first weighing has no gain (AC-07). */
export default function WeighingHistory({ weighings, loading, error }: WeighingHistoryProps) {
  if (loading) return <p className="text-sm text-muted-foreground">Cargando pesajes…</p>;
  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (weighings.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay pesajes. Registrá el primero.</p>;
  }
  const newestFirst = [...weighings].reverse();
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">Historial de pesajes</caption>
        <thead className="bg-muted/50 text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Fecha</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Peso</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Ganancia</th>
          </tr>
        </thead>
        <tbody>
          {newestFirst.map((w) => (
            <tr key={w.id} className="border-t border-border">
              <td className="px-3 py-2">{formatIsoDate(w.weighedOn)}</td>
              <td className="px-3 py-2 text-right">{weightLabel(w.weightKg)}</td>
              <td className="px-3 py-2 text-right">{dailyGainLabel(w.dailyGainKg)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
