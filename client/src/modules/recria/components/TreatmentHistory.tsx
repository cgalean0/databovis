import type { HistoryEntry } from "../domain/health.ts";
import { formatIsoDate } from "../domain/rules.ts";

/** The calf's treatments in Guachera and Recría, newest first (already sorted by clinicalHistory). */
export default function TreatmentHistory({ treatments }: { treatments: HistoryEntry[] }) {
  if (treatments.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay tratamientos en Guachera ni en Recría.</p>;
  }
  const newestFirst = treatments;
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <caption className="sr-only">Historial clínico en Guachera y Recría</caption>
        <thead className="bg-muted/50 text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Inicio</th>
            <th scope="col" className="px-3 py-2 font-medium">Área</th>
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
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    t.areaLabel === "Recría" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {t.areaLabel}
                </span>
              </td>
              <td className="px-3 py-2">
                {t.medicamento}
                <span className="block text-xs text-muted-foreground">
                  {t.via} · {t.frecuencia}
                  {t.fechaFin ? ` · hasta ${formatIsoDate(t.fechaFin)}` : ""}
                </span>
              </td>
              <td className="px-3 py-2">{t.dosis}</td>
              <td className="px-3 py-2">{t.patologia || t.motivo}</td>
              <td className="px-3 py-2 break-words">{t.responsable}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
