import type { PeriodoAdmin } from "../../../utils/adminMetrics";

const OPCIONES: { id: PeriodoAdmin; label: string }[] = [
  { id: "mensual", label: "Mensual" },
  { id: "6-meses", label: "6 Meses" },
  { id: "anual", label: "Anual" },
];

/** Period of the admin figures, shared by the general dashboard and the costs section. */
export default function PeriodSelector({ periodo, setPeriodo }: { periodo: PeriodoAdmin; setPeriodo: (periodo: PeriodoAdmin) => void }) {
  return (
    <div role="group" aria-label="Período" className="flex flex-wrap items-center justify-end gap-2">
      {OPCIONES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={periodo === id}
          onClick={() => setPeriodo(id)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
            periodo === id ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
