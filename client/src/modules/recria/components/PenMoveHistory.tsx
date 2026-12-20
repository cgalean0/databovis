import { formatDateTime, penLabel } from "../domain/pens.ts";
import type { PenMove } from "../domain/types.ts";
import { ALERT } from "./formStyles";
import { useStaffName } from "../hooks/useStaffName";

interface PenMoveHistoryProps {
  moves: PenMove[];
  loading: boolean;
  error: string | null;
}

/** Pen moves of one animal, newest first as served (R-03). */
export default function PenMoveHistory({ moves, loading, error }: PenMoveHistoryProps) {
  const nameOf = useStaffName();
  if (loading) return <p className="text-sm text-muted-foreground">Cargando movimientos…</p>;
  if (error) return <p role="alert" className={ALERT}>{error}</p>;
  if (moves.length === 0) return <p className="text-sm text-muted-foreground">Sin movimientos de corral registrados.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">Historial de corrales del animal</caption>
        <thead className="bg-muted/50 text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Fecha</th>
            <th scope="col" className="px-3 py-2 font-medium">Desde</th>
            <th scope="col" className="px-3 py-2 font-medium">Hacia</th>
            <th scope="col" className="px-3 py-2 font-medium">Quién</th>
          </tr>
        </thead>
        <tbody>
          {moves.map((m) => (
            <tr key={m.id} className="border-t border-border">
              <td className="whitespace-nowrap px-3 py-2">{formatDateTime(m.movedAt)}</td>
              <td className="px-3 py-2">{penLabel(m.fromPenNumber)}</td>
              <td className="px-3 py-2">{penLabel(m.toPenNumber)}</td>
              <td className="px-3 py-2">{nameOf(m.movedBy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
