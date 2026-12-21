import type { TratamientoRecord } from "../../../app/data/clinicalTypes";
import { formatIsoDate } from "../domain/rules.ts";

/** Treatments recorded by Recría for one calf, newest first. */
export default function TreatmentHistory({ treatments }: { treatments: TratamientoRecord[] }) {
  if (treatments.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay tratamientos en Recría.</p>;
  }
  const newestFirst = [...treatments].reverse();
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <caption className="sr-only">Historial clínico en Recría</caption>
        <thead className="bg-muted/50 text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Inicio</th>
            <th scope="col" className="px-3 py-2 font-medium">Medicamento</th>
            <th scope="col" className="px-3 py-2 font-medium">Dosis</th>
            <th scope="col" className="px-3 py-2 font-medium">Motivo</th>
            <th scope="col" className="px-3 py-2 font-medium">Responsable</th>
          </tr>
        </thead>
        <tbody>
          {newestFirst.map((t) => (
            <tr key={t.id} className="border-t border-border">
              <td className="px-3 py-2 tabular-nums">{formatIsoDate(t.fechaInicio)}</td>
              <td className="px-3 py-2">
                {t.medicamento}
                <span className="block text-xs text-muted-foreground">
                  {t.via} · {t.frecuencia}
                  {t.fechaFin ? ` · hasta ${formatIsoDate(t.fechaFin)}` : ""}
                </span>
              </td>
              <td className="px-3 py-2">{t.dosis}</td>
              <td className="px-3 py-2">{t.motivo}</td>
              <td className="px-3 py-2 break-words">{t.responsable}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
