import { Droplets, Info, Sun, Sunset } from "lucide-react";
import {
  MAX_DELAY_WEEKS,
  RECIBIDOR_LITERS,
  type MilkOrder,
} from "../domain/milkOrder.ts";

interface GuacheraLitrosProps {
  order: MilkOrder;
  /** Delay (weeks) per calf id, kept on the server. */
  delays: Record<string, number>;
  /** Calf whose delay is being saved. */
  savingId: string | null;
  error: string | null;
  onSetDelay: (calfId: string, weeks: number) => void | Promise<unknown>;
}

const formatLiters = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

const DELAY_OPTIONS = Array.from({ length: MAX_DELAY_WEEKS + 1 }, (_, weeks) => ({
  weeks,
  label: weeks === 0 ? "Sin atraso" : weeks === 1 ? "1 semana" : `${weeks} semanas`,
}));

function OrderCard({ title, liters, icon, tone }: {
  title: string;
  liters: number;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <div className={`min-w-0 rounded-xl border-2 p-4 sm:p-5 ${tone}`}>
      <p className="mb-2 flex items-center gap-2 text-sm font-medium">
        {icon} {title}
      </p>
      <p className="font-serif text-4xl font-bold">
        Pedir {formatLiters(liters)} <span className="text-2xl">L</span>
      </p>
    </div>
  );
}

/** "Pedido al tambo": liters to ask the dairy for each toma, from the calves in guachera. */
export default function GuacheraLitros({ order, delays, savingId, error, onSetDelay }: GuacheraLitrosProps) {
  const { recibidor, hembras, machos } = order;
  return (
    <div className="mx-auto max-w-5xl pb-[calc(var(--vet-bottom-nav-height,60px)+env(safe-area-inset-bottom,0px)+16px)] lg:pb-0">
      <div className="mb-5">
        <h2 className="font-serif text-xl text-foreground">Pedido al tambo</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Litros de leche que hay que pedir para cada toma.
        </p>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <OrderCard
          title="Toma de la mañana"
          liters={order.perToma}
          icon={<Sun size={16} aria-hidden="true" />}
          tone="border-amber-200 bg-amber-50 text-amber-900"
        />
        <OrderCard
          title="Toma de la tarde"
          liters={order.perToma}
          icon={<Sunset size={16} aria-hidden="true" />}
          tone="border-blue-200 bg-blue-50 text-blue-900"
        />
        <OrderCard
          title="Total del día"
          liters={order.perDay}
          icon={<Droplets size={16} aria-hidden="true" />}
          tone="border-emerald-200 bg-emerald-50 text-emerald-900"
        />
      </div>

      <p className="mb-6 flex items-start gap-2 text-sm text-muted-foreground">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Se actualiza solo con cada ingreso, cada cambio de etapa o de corral y cada atraso que cargues.
        </span>
      </p>

      <div role="status" aria-live="polite">
        {error ? (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
        ) : null}
      </div>

      <section aria-labelledby="milk-recibidor" className="mb-6 rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h3 id="milk-recibidor" className="font-serif text-base text-foreground">Recibidor</h3>
          <span className="font-mono text-sm font-semibold text-foreground">
            {formatLiters(recibidor.litersPerToma)} L
          </span>
        </div>
        <p className="px-4 py-3 text-sm text-muted-foreground sm:px-5">
          {recibidor.count === 0
            ? "Sin terneros en recibidor."
            : `${recibidor.count} ${recibidor.count === 1 ? "ternero" : "terneros"} × ${RECIBIDOR_LITERS} L por toma.`}
        </p>
      </section>

      <section aria-labelledby="milk-hembras" className="mb-6 rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h3 id="milk-hembras" className="font-serif text-base text-foreground">Hembras</h3>
          <span className="font-mono text-sm font-semibold text-foreground">
            {formatLiters(hembras.reduce((s, r) => s + r.litersPerToma, 0))} L
          </span>
        </div>
        {hembras.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground sm:px-5">Sin hembras tomando leche.</p>
        ) : (
          <ul className="divide-y divide-border">
            {hembras.map((row) => {
              const value = delays[row.calfId] ?? 0;
              return (
                <li
                  key={row.calfId}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{row.label}</p>
                    <p className="text-xs text-muted-foreground">
                      Semana {row.week}
                      {row.delay > 0 ? ` · va como semana ${row.adjustedWeek}` : ""} · {formatLiters(row.litersPerToma)} L por toma
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>Atraso</span>
                    <select
                      aria-label={`Atraso de ${row.label}`}
                      value={value}
                      disabled={savingId === row.calfId}
                      onChange={(e) => void onSetDelay(row.calfId, Number(e.target.value))}
                      className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground disabled:opacity-60"
                    >
                      {DELAY_OPTIONS.map((o) => (
                        <option key={o.weeks} value={o.weeks}>{o.label}</option>
                      ))}
                    </select>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="milk-machos" className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h3 id="milk-machos" className="font-serif text-base text-foreground">Machos por corral</h3>
          <span className="font-mono text-sm font-semibold text-foreground">
            {formatLiters(machos.reduce((s, r) => s + r.litersPerToma, 0))} L
          </span>
        </div>
        {machos.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground sm:px-5">Sin machos en corral.</p>
        ) : (
          <ul className="divide-y divide-border">
            {machos.map((row) => (
              <li
                key={row.penId ?? "sin-corral"}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{row.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.count} {row.count === 1 ? "ternero" : "terneros"} · semana {row.week}
                    {row.adjustedWeek !== row.week ? ` · va como semana ${row.adjustedWeek}` : ""}
                    {row.penId === null
                      ? ` · ${row.groups} ${row.groups === 1 ? "grupo" : "grupos"} de hasta 12, asignales un corral en Corrales`
                      : ""}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-foreground">
                  {formatLiters(row.litersPerToma)} L
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
