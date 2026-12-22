import { Calculator } from "lucide-react";
import type { ReactNode } from "react";
import type { ExitCost, ProductionSummary } from "../costoAnimal/domain/productionSummary";
import { formatAmount } from "../costoAnimal/views/presenters";

const STAGES = [
  ["PREPARTO", "Pre-parto"],
  ["GUACHERA", "Guachera"],
  ["RECRIA", "Recría"],
] as const;

const ITEMS = [
  ["milk", "Leche"],
  ["health", "Sanidad"],
  ["diet", "Dieta"],
] as const;

function Card({ title, value, children }: { title: string; value: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-5">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="break-words font-serif text-2xl tabular-nums">{value}</p>
      <div className="space-y-1 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

function ExitLine({ stage, exit }: { stage: string; exit: ExitCost }) {
  return (
    <p>
      <span className="font-medium text-foreground">{stage}:</span>{" "}
      {exit.perCalf === null ? "sin egresos en el período" : `${formatAmount(exit.perCalf)} por ternero · ${exit.count} ${exit.count === 1 ? "salió" : "salieron"}`}
    </p>
  );
}

/**
 * Admin › Costos › Producción (008, extended by 026 D-12): what the period cost with the
 * cost of each animal and the 025 prices, the mortality loss and the cost per calf that left.
 */
export default function AdminProductionCosts({ summary }: { summary: ProductionSummary }) {
  const { deaths, exits } = summary;
  return (
    <section aria-labelledby="costos-titulo" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Calculator size={20} aria-hidden="true" className="text-primary" />
        <h2 id="costos-titulo" className="font-serif text-2xl">Costo de producción</h2>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0 space-y-3 rounded-2xl bg-primary p-5 text-primary-foreground md:col-span-2 lg:col-span-1">
          <h3 className="text-sm font-medium">Gastado en el período</h3>
          <p className="break-words font-serif text-3xl tabular-nums">{formatAmount(summary.total)}</p>
          <dl className="space-y-1 text-sm">
            {STAGES.map(([id, label]) => (
              <div key={id} className="flex justify-between gap-2">
                <dt>{label}</dt>
                <dd className="tabular-nums">{formatAmount(summary.byStage[id].total)}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-primary-foreground/20 pt-2 text-xs">
            {ITEMS.map(([id, label]) => `${label} ${formatAmount(summary.byItem[id])}`).join(" · ")}
          </p>
        </div>
        <Card title="Pérdida por mortalidad" value={formatAmount(deaths.loss)}>
          <p>
            {deaths.count === 0 ? "Sin muertes en el período" : `${deaths.count} ${deaths.count === 1 ? "muerte" : "muertes"} · promedio ${formatAmount(deaths.average)}`}
          </p>
          {deaths.incomplete > 0 && <p className="text-amber-700">{deaths.incomplete} con datos incompletos: no entran en la pérdida ni en el promedio.</p>}
          <p>Todo lo que costaron desde que nacieron hasta su muerte. No se suma al gasto del período.</p>
        </Card>
        <Card title="Costo por ternero egresado" value={exits.guachera.perCalf === null ? "Sin egresos" : formatAmount(exits.guachera.perCalf)}>
          <ExitLine stage="Guachera" exit={exits.guachera} />
          <ExitLine stage="Recría" exit={exits.recria} />
          <p>Gasto de la etapa en el período / terneros que salieron de ella = $ por ternero. Guachera incluye Pre-parto.</p>
        </Card>
      </div>
      <p className="text-sm text-muted-foreground">
        Con los precios de la pestaña Precios: leche según la tabla de consumo, las dosis dadas y las dietas de Recría. Nominal, sin ajustar por IPC.
        {summary.incomplete > 0 && ` ${summary.incomplete} animales con datos incompletos no se suman.`}
      </p>
    </section>
  );
}
