import { useMemo, useState } from "react";
import type { Sexo } from "../../../../types/ternero";
import { rangoPeriodo, type PeriodoAdmin } from "../../../../utils/adminMetrics";
import AdminLoadStatus from "../../components/AdminLoadStatus";
import PeriodSelector from "../../components/PeriodSelector";
import { periodSpending, type SexSpending } from "../domain/periodSummary";
import { stageSummary, type StageSummary } from "../domain/stageSummary";
import { weeklySummary } from "../domain/weeklyCost";
import { useAnimalCosts } from "../hooks/useAnimalCosts";
import { COMPACT, CostHistogram, WeeklyCostChart } from "./CostCharts";
import { costExtremes, sexCosts, sexTotals, type Extremes } from "./costSpread";
import { formatAmount, type SexFilter } from "./presenters";

const SEXES_OF: Record<SexFilter, readonly Sexo[]> = { TODOS: ["H", "M"], H: ["H"], M: ["M"] };

const FILTERS: { id: SexFilter; label: string }[] = [
  { id: "TODOS", label: "Todos" },
  { id: "H", label: "Hembras" },
  { id: "M", label: "Machos" },
];

const PERIOD_LABEL: Record<PeriodoAdmin, string> = { mensual: "el último mes", "6-meses": "los últimos 6 meses", anual: "el último año" };

function SpendingCard({ title, value }: { title: string; value: SexSpending }) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">{formatAmount(value.total)}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {value.animals} animales · {value.average === null ? "sin animales en el período" : `${formatAmount(value.average)} por animal`}
      </p>
    </article>
  );
}

function ExtremesCard({ title, value }: { title: string; value: Extremes }) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {value === null ? (
        <p className="mt-2 text-sm text-muted-foreground">Sin animales con el costo completo.</p>
      ) : (
        <dl className="mt-2 grid grid-cols-2 gap-3">
          {([["Costó más", value.max], ["Costó menos", value.min]] as const).map(([label, item]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-mono text-lg font-bold tabular-nums text-foreground">{formatAmount(item.total)}</dd>
              <dd className="font-mono text-xs text-muted-foreground">{item.label}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

const STAGE_LABEL: Record<StageSummary["stage"], string> = { PREPARTO: "Pre-parto", GUACHERA: "Guachera", RECRIA: "Recría" };

/** One stage across the herd (D-10): per day (per animal in Pre-parto), and what it is made of. */
function StageCard({ value }: { value: StageSummary }) {
  const perAnimalOnly = value.stage === "PREPARTO";
  const headline = perAnimalOnly ? value.perAnimal : value.perDay;
  const parts = [
    ["Leche", value.milk],
    ["Sanidad", value.health],
    ["Dieta", value.diet],
  ] as const;
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">{STAGE_LABEL[value.stage]}</h3>
      {value.animals === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Ningún animal con el costo completo.</p>
      ) : (
        <>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
            {formatAmount(headline ?? 0)}
            <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">{perAnimalOnly ? "por animal" : "por día"}</span>
          </p>
          {!perAnimalOnly && <p className="text-xs text-muted-foreground">{formatAmount(value.perAnimal ?? 0)} por animal en promedio</p>}
          <dl className="mt-3 space-y-1 border-t border-border pt-2 text-xs">
            {parts.map(([label, amount]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-mono tabular-nums text-foreground">
                  {value.total > 0 ? `${COMPACT.format((amount / value.total) * 100)} %` : "—"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">
            {value.animals} animales{value.incomplete > 0 && ` · ${value.incomplete} incompletos, no se cuentan`}
          </p>
        </>
      )}
    </article>
  );
}

/** Admin › Costos › Por animal (spec 026): period spending by sex (D-08), extremes and how the costs spread (D-09), cost by stage (D-10) and per week of life (D-11). */
export default function AnimalCostsView({ periodo, setPeriodo }: { periodo: PeriodoAdmin; setPeriodo: (periodo: PeriodoAdmin) => void }) {
  const { records, failed, now, costs, loading, error, reload } = useAnimalCosts();
  const [sex, setSex] = useState<SexFilter>("TODOS");

  const spending = useMemo(() => {
    if (now === null) return null;
    const { desde, hasta } = rangoPeriodo(periodo, new Date(now));
    return periodSpending(records.map((r) => ({ sex: r.input.sex, cost: costs.get(r.id) ?? null })), { from: desde.getTime(), to: hasta.getTime() });
  }, [records, costs, now, periodo]);
  const extremes = useMemo(() => costExtremes(records, costs), [records, costs]);
  const totals = useMemo(() => sexTotals(records, costs, sex), [records, costs, sex]);
  const byTotal = useMemo(() => totals.values.map((v) => ({ value: v.total, sex: v.sex })), [totals]);
  const byDay = useMemo(() => totals.values.map((v) => ({ value: v.perDay, sex: v.sex })), [totals]);
  const sexes = SEXES_OF[sex];
  const weeks = useMemo(
    () => weeklySummary(records.filter((r) => r.status !== "EN_PREPARTO" && (sex === "TODOS" || r.input.sex === sex)).map((r) => ({ sex: r.input.sex, cost: costs.get(r.id) ?? null }))),
    [records, costs, sex],
  );
  const stages = useMemo(() => stageSummary(sexCosts(records, costs, sex)), [records, costs, sex]);

  return (
    <div className="space-y-6">
      <AdminLoadStatus loading={loading} error={error} warning={failed ? `No se pudieron leer ${failed} animales; no se cuentan.` : null} reload={reload} />

      {!loading && !error && spending && (
        <>
          <section aria-labelledby="gasto-periodo" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="gasto-periodo" className="font-serif text-lg text-foreground">Gastado en {PERIOD_LABEL[periodo]}</h2>
              <PeriodSelector periodo={periodo} setPeriodo={setPeriodo} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <SpendingCard title="Hembras" value={spending.H} />
              <SpendingCard title="Machos" value={spending.M} />
              <SpendingCard title="Total" value={spending.all} />
            </div>
            <p className="text-xs text-muted-foreground">
              Solo los días dentro del período, de los animales que estuvieron en el campo. Nominal, sin ajustar por IPC.
              {spending.incomplete > 0 && ` ${spending.incomplete} animales con datos incompletos no se suman.`}
            </p>
          </section>

          <section aria-labelledby="extremos" className="space-y-3">
            <h2 id="extremos" className="font-serif text-lg text-foreground">El que más costó y el que menos</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <ExtremesCard title="Hembras" value={extremes.H} />
              <ExtremesCard title="Machos" value={extremes.M} />
            </div>
            <p className="text-xs text-muted-foreground">Costo de cada animal desde que nació hasta hoy, su egreso o su muerte. Nominal. No cuenta a los que siguen en Pre-parto.</p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <p className="text-sm font-semibold text-foreground">Costo por etapa y distribución</p>
            <div role="group" aria-label="Sexo" className="flex gap-1 rounded-xl bg-muted p-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={sex === f.id}
                  onClick={() => setSex(f.id)}
                  className={`tap-target rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                    sex === f.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <section aria-labelledby="etapas" className="space-y-3">
            <h2 id="etapas" className="font-serif text-lg text-foreground">Cuánto cuesta cada etapa</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {stages.map((s) => (
                <StageCard key={s.stage} value={s} />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Promedio de los animales que pasaron por cada etapa, hasta hoy, su egreso o su muerte. Nominal. Pre-parto dura horas: se mide por animal.
            </p>
          </section>

          <section aria-labelledby="distribucion" className="space-y-3">
            <h2 id="distribucion" className="font-serif text-lg text-foreground">Cuántos terneros cuestan cuánto</h2>

            {totals.values.length === 0 ? (
              <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">No hay animales con el costo completo.</p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                <CostHistogram
                  title="Costo total"
                  hint="Desde que nació hasta hoy, su egreso o su muerte. Los más viejos cuestan más."
                  axis="Costo total del ternero"
                  items={byTotal}
                  sexes={sexes}
                />
                <CostHistogram
                  title="Costo por día de vida"
                  hint="El total dividido los días de vida: compara terneros de distinta edad."
                  axis="Costo por día de vida"
                  items={byDay}
                  sexes={sexes}
                />
              </div>
            )}
            {totals.incomplete > 0 && <p className="text-xs text-amber-800">{totals.incomplete} animales con datos incompletos no están en los gráficos.</p>}
          </section>

          <section aria-labelledby="semanas" className="space-y-3">
            <h2 id="semanas" className="font-serif text-lg text-foreground">Cuánto cuesta cada semana de vida</h2>
            {weeks.length === 0 ? (
              <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Todavía no hay 5 terneros que hayan terminado su primera semana.</p>
            ) : (
              <WeeklyCostChart rows={weeks} sexes={sexes} />
            )}
          </section>
        </>
      )}
    </div>
  );
}
