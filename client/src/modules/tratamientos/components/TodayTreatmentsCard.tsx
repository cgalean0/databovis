import { useLayoutEffect, useRef, useState } from "react";
import { ListChecks } from "lucide-react";
import AnimalNumber from "../../../components/ui/AnimalNumber";
import { useTodayTreatments } from "../hooks/useTodayTreatments.ts";
import {
  countToday,
  formatDueTime,
  previewItem,
  PREVIEW_VISIBLE,
  type TodayArea,
} from "../domain/today.ts";

interface TodayTreatmentsCardProps {
  area: TodayArea;
  performedBy: string;
  /** Switches the panel to the detailed section. */
  onSeeAll: () => void;
}

/** Quick view: counts and the next doses due today. */
export default function TodayTreatmentsCard({ area, performedBy, onSeeAll }: TodayTreatmentsCardProps) {
  const { items, loading, error, refresh } = useTodayTreatments(area, performedBy);
  const counts = countToday(items);
  // The card is as tall as two items; the rest scroll inside it (feature 026 S4).
  const listRef = useRef<HTMLUListElement>(null);
  const [maxHeight, setMaxHeight] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const list = listRef.current;
    const next = list?.children[PREVIEW_VISIBLE] as HTMLElement | undefined;
    setMaxHeight(list && next ? next.offsetTop - list.offsetTop - 8 : undefined);
  }, [items]);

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
        <ul
          ref={listRef}
          tabIndex={items.length > PREVIEW_VISIBLE ? 0 : undefined}
          aria-label={`Tratamientos de hoy: ${items.length}`}
          className="space-y-2 overflow-y-auto overscroll-contain pr-1 focus-visible:outline-2 focus-visible:outline-ring"
          style={maxHeight !== undefined ? { maxHeight } : undefined}
        >
          {items.map((item) => {
            const line = previewItem(item);
            return (
              <li key={item.doseId} className="flex items-start justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2">
                <div className="min-w-0">
                  <AnimalNumber value={line.number} />
                  <p className="break-words text-sm font-semibold text-foreground">{line.dose}</p>
                  <p className="break-words text-xs text-muted-foreground">{line.detail}</p>
                </div>
                <span
                  className={`shrink-0 text-xs font-medium ${item.overdue ? "text-red-700" : "text-muted-foreground"}`}
                >
                  {item.overdue ? "Atrasada" : formatDueTime(item.dueAt)}
                </span>
              </li>
            );
          })}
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
