import { animalNumber } from "../../../utils/ids";
import { Check, RefreshCw } from "lucide-react";
import { useTodayTreatments } from "../hooks/useTodayTreatments.ts";
import {
  countToday,
  doseLabel,
  formatDueTime,
  groupByCalf,
  itemSubtitle,
  onlyCalves,
  type TodayArea,
} from "../domain/today.ts";

interface TodayTreatmentsViewProps {
  area: TodayArea;
  performedBy: string;
  /** Only these calves' doses, e.g. a distribution zone (feature 026 S1). */
  calfIds?: readonly string[];
  title?: string;
}

/** Detailed to-do list of today's doses, by calf, with "Dada" per dose. */
export default function TodayTreatmentsView({
  area,
  performedBy,
  calfIds,
  title = "Tratamientos de hoy",
}: TodayTreatmentsViewProps) {
  const { items: allItems, loading, error, savingIds, actionError, lastGiven, refresh, markGiven } = useTodayTreatments(
    area,
    performedBy,
  );
  const items = onlyCalves(allItems, calfIds);
  const counts = countToday(items);
  const groups = groupByCalf(items);

  return (
    <section aria-labelledby="today-view-title" className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="today-view-title" className="font-serif text-xl text-foreground">
            {title}
          </h2>
          {!loading && !error ? (
            <p className="text-sm text-muted-foreground">
              {counts.pending} pendientes · {counts.overdue} atrasadas
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-foreground touch-manipulation hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Actualizar
        </button>
      </div>

      <div role="status" aria-live="polite">
        {lastGiven ? (
          <p className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Dosis registrada como dada.
          </p>
        ) : null}
      </div>
      {actionError ? (
        <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando tratamientos…</p>
      ) : error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          No pudimos cargar los tratamientos de hoy. {error}{" "}
          <button type="button" onClick={() => void refresh()} className="min-h-11 font-semibold underline">
            Reintentar
          </button>
        </p>
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <p className="font-medium text-foreground">No hay tratamientos pendientes para hoy.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <article key={group.calfId} className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-2">
                <span className="block font-mono text-xs uppercase tracking-widest text-muted-foreground">Ternero</span>
                <span className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(group.doses[0])}</span>
              </h3>
              <ul className="divide-y divide-border">
                {group.doses.map((item) => {
                  const saving = savingIds.includes(item.doseId);
                  return (
                    <li key={item.doseId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                          {doseLabel(item.number, item.total)}
                          <span className="text-xs font-normal text-muted-foreground">
                            {formatDueTime(item.dueAt)} hs
                          </span>
                          {item.overdue ? (
                            <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                              Atrasada
                            </span>
                          ) : null}
                        </p>
                        <p className="break-words text-xs text-muted-foreground">{itemSubtitle(item)}</p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void markGiven(item)}
                        aria-label={`Marcar como dada: ${group.label}, ${doseLabel(item.number, item.total)}`}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 text-sm font-semibold text-emerald-800 touch-manipulation hover:bg-emerald-100 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <Check size={16} aria-hidden="true" />
                        {saving ? "Guardando…" : "Dada"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
