import { ListChecks } from "lucide-react";
import { useTodayTreatments } from "../hooks/useTodayTreatments.ts";
import { countToday, formatDueTime, itemSubtitle, itemTitle, type TodayArea } from "../domain/today.ts";

interface TodayTreatmentsCardProps {
  area: TodayArea;
  performedBy: string;
  /** Switches the panel to the detailed section. */
  onSeeAll: () => void;
}

const PREVIEW = 3;

/** Quick view: counts and the next doses due today. */
export default function TodayTreatmentsCard({ area, performedBy, onSeeAll }: TodayTreatmentsCardProps) {
  const { items, loading, error, refresh } = useTodayTreatments(area, performedBy);
  const counts = countToday(items);

  return (
    <section aria-labelledby={`today-card-${area}`} className="mb-5 rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id={`today-card-${area}`} className="flex items-center gap-2 font-serif text-lg text-foreground">
          <ListChecks size={18} aria-hidden="true" />
          Tratamientos de hoy
        </h2>
        {!loading && !error ? (
          <p className="text-sm text-muted-foreground">
            {counts.pending} pendientes · {counts.overdue} atrasadas
          </p>
        ) : null}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando tratamientos…</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-700">
          No pudimos cargar los tratamientos de hoy. {error}{" "}
          <button type="button" onClick={() => void refresh()} className="min-h-11 font-semibold underline">
            Reintentar
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay tratamientos pendientes para hoy.</p>
      ) : (
        <ul className="space-y-2">
          {items.slice(0, PREVIEW).map((item) => (
            <li key={item.doseId} className="flex items-start justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-foreground">{itemTitle(item)}</p>
                <p className="break-words text-xs text-muted-foreground">{itemSubtitle(item)}</p>
              </div>
              <span
                className={`shrink-0 text-xs font-medium ${item.overdue ? "text-red-700" : "text-muted-foreground"}`}
              >
                {item.overdue ? "Atrasada" : formatDueTime(item.dueAt)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!loading && !error && items.length > 0 ? (
        <button
          type="button"
          onClick={onSeeAll}
          className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground touch-manipulation hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Ver todos
        </button>
      ) : null}
    </section>
  );
}
