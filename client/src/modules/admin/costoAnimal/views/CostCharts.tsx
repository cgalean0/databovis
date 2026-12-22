import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Sexo } from "../../../../types/ternero";
import type { WeekBand, WeekRow } from "../domain/weeklyCost";
import { costHistogram, type HistogramBin } from "./costSpread";
import { formatAmount } from "./presenters";

// Charts of the Por animal tab (spec 026): the cost histograms (D-09) and the
// cost per week of life (D-11). Females pink, males blue: the pair passes the
// palette checks (chroma, contrast on --card, colorblind separation).

export const SEX_COLOR: Record<Sexo, string> = { H: "#d6457a", M: "#2f6fd0" };
const SEX_LABEL: Record<Sexo, string> = { H: "Hembras", M: "Machos" };

export const COMPACT = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
/** Axis money: "$ 150 mil", "$ 1,2 M". */
export function compactMoney(value: number): string {
  if (value >= 1_000_000) return `$ ${COMPACT.format(value / 1_000_000)} M`;
  if (value >= 1_000) return `$ ${COMPACT.format(value / 1_000)} mil`;
  return `$ ${COMPACT.format(value)}`;
}
const rangeLabel = (b: HistogramBin) => `${compactMoney(b.from)} a ${compactMoney(b.to)}`;

const GRID = "rgba(44,30,9,0.07)";
const TICK = { fontSize: 11, fill: "var(--muted-foreground)" };
const AXIS_LABEL = { fontSize: 12, fill: "var(--foreground)" };
const Y_LABEL = { value: "Cantidad de terneros", angle: -90, position: "insideLeft", offset: 10, dy: 64, ...AXIS_LABEL } as const;

function SexLegend({ sexes }: { sexes: readonly Sexo[] }) {
  if (sexes.length < 2) return null;
  return (
    <ul className="mb-1 flex gap-4 text-xs text-muted-foreground" aria-hidden="true">
      {sexes.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SEX_COLOR[s] }} />
          {SEX_LABEL[s]}
        </li>
      ))}
    </ul>
  );
}

function ShowTable({ children }: { children: React.ReactNode }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">Ver como tabla</summary>
      <div className="mt-2 overflow-x-auto">{children}</div>
    </details>
  );
}

function BinTooltip({ active, payload }: { active?: boolean; payload?: { payload: HistogramBin }[] }) {
  const bin = payload?.[0]?.payload;
  if (!active || !bin) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-foreground">{rangeLabel(bin)}</p>
      <p className="text-muted-foreground">
        {bin.count} terneros · {COMPACT.format(bin.pct)} %
      </p>
      {bin.H > 0 && bin.M > 0 && (
        <p className="text-muted-foreground">
          {bin.H} hembras · {bin.M} machos
        </p>
      )}
    </div>
  );
}

/** One histogram of the cost spread (D-09): ranges of cost and how many calves of each sex fall in each. */
export function CostHistogram({ title, hint, axis, items, sexes }: { title: string; hint: string; axis: string; items: readonly { value: number; sex: Sexo }[]; sexes: readonly Sexo[] }) {
  const { bins } = costHistogram(items);
  return (
    <article className="min-w-0 rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mb-2 text-xs text-muted-foreground">
        {hint} {items.length} terneros.
      </p>
      <SexLegend sexes={sexes} />
      <div className="h-64" role="img" aria-label={`${title}: ${bins.map((b) => `${rangeLabel(b)}, ${b.count} terneros`).join("; ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bins} margin={{ top: 8, right: 8, left: 0, bottom: 16 }} barCategoryGap={2}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
            <XAxis dataKey="from" tickFormatter={compactMoney} tick={TICK} tickLine={false} axisLine={false} interval="preserveStartEnd" label={{ value: axis, position: "insideBottom", offset: -12, ...AXIS_LABEL }} />
            <YAxis allowDecimals={false} width={44} tick={TICK} tickLine={false} axisLine={false} label={Y_LABEL} />
            <Tooltip content={<BinTooltip />} cursor={{ fill: "rgba(44,30,9,0.05)" }} />
            {sexes.map((s, i) => (
              <Bar key={s} dataKey={s} name={SEX_LABEL[s]} stackId="sexo" fill={SEX_COLOR[s]} stroke="var(--card)" strokeWidth={1} radius={i === sexes.length - 1 ? [4, 4, 0, 0] : 0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ShowTable>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 font-medium">{title}</th>
              {sexes.length > 1 && sexes.map((s) => <th key={s} className="py-1 text-right font-medium">{SEX_LABEL[s]}</th>)}
              <th className="py-1 text-right font-medium">Terneros</th>
              <th className="py-1 text-right font-medium">%</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {bins.map((b) => (
              <tr key={b.from} className="border-t border-border">
                <td className="py-1">{rangeLabel(b)}</td>
                {sexes.length > 1 && sexes.map((s) => <td key={s} className="py-1 text-right">{b[s]}</td>)}
                <td className="py-1 text-right">{b.count}</td>
                <td className="py-1 text-right">{COMPACT.format(b.pct)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ShowTable>
    </article>
  );
}

const bandText = (b: WeekBand) => `el 80 % cuesta entre ${formatAmount(b.low)} y ${formatAmount(b.high)} · la mitad, menos de ${formatAmount(b.median)} · ${b.animals} terneros`;

function WeekTooltip({ active, payload, sexes }: { active?: boolean; payload?: { payload: WeekRow }[]; sexes: readonly Sexo[] }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="max-w-xs rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-foreground">Semana {row.week} de vida</p>
      {sexes.map((s) => {
        const b = row[s];
        return (
          b && (
            <p key={s} className="mt-1 text-muted-foreground">
              <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: SEX_COLOR[s] }} />
              <span className="font-semibold text-foreground">{SEX_LABEL[s]}:</span> {bandText(b)}
            </p>
          )
        );
      })}
    </div>
  );
}

/**
 * Cost per week of life (D-11): for each sex a band with the middle 80 % of the calves (10th to 90th
 * percentile) and a line with the median. Only weeks that enough calves finished.
 */
export function WeeklyCostChart({ rows, sexes }: { rows: readonly WeekRow[]; sexes: readonly Sexo[] }) {
  const data = rows.map((r) => ({
    ...r,
    ...Object.fromEntries(sexes.flatMap((s) => [[`${s}band`, r[s] ? [r[s].low, r[s].high] : null], [`${s}median`, r[s]?.median ?? null]])),
  }));
  return (
    <article className="min-w-0 rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">Costo de cada semana de vida</h3>
      <p className="mb-2 text-xs text-muted-foreground">
        Lo que cuesta un ternero en cada semana desde que nació. La franja es donde cae el 80 % de los terneros y la línea, la mitad (mediana). Solo las semanas completas
        y que terminaron al menos 5 terneros.
      </p>
      <SexLegend sexes={sexes} />
      <div className="h-72" role="img" aria-label={`Costo por semana de vida: ${rows.map((r) => `semana ${r.week}, ${bandText(r.all)}`).join("; ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
            <XAxis dataKey="week" tick={TICK} tickLine={false} axisLine={false} interval="preserveStartEnd" label={{ value: "Semana de vida", position: "insideBottom", offset: -12, ...AXIS_LABEL }} />
            <YAxis tickFormatter={compactMoney} width={64} tick={TICK} tickLine={false} axisLine={false} label={{ ...Y_LABEL, value: "Costo de la semana", dy: 56 }} />
            <Tooltip content={<WeekTooltip sexes={sexes} />} cursor={{ stroke: "rgba(44,30,9,0.25)" }} />
            {sexes.map((s) => (
              <Area key={`${s}band`} dataKey={`${s}band`} name={`${SEX_LABEL[s]}, 80 %`} fill={SEX_COLOR[s]} fillOpacity={0.18} stroke="none" isAnimationActive={false} connectNulls />
            ))}
            {sexes.map((s) => (
              <Line key={`${s}median`} dataKey={`${s}median`} name={`${SEX_LABEL[s]}, mediana`} stroke={SEX_COLOR[s]} strokeWidth={2} dot={false} isAnimationActive={false} connectNulls />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ShowTable>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 font-medium">Semana</th>
              {sexes.map((s) => (
                <th key={s} className="py-1 text-right font-medium">
                  {SEX_LABEL[s]}: 80 % entre · mediana · terneros
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {rows.map((r) => (
              <tr key={r.week} className="border-t border-border">
                <td className="py-1">{r.week}</td>
                {sexes.map((s) => {
                  const b = r[s];
                  return (
                    <td key={s} className="py-1 text-right">
                      {b ? `${compactMoney(b.low)} y ${compactMoney(b.high)} · ${compactMoney(b.median)} · ${b.animals}` : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ShowTable>
    </article>
  );
}
