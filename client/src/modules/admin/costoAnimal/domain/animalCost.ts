import { valueDoses, type AppliedDose } from "../../costos/domain/drugPricing.ts";
import { genericDietId, resolvePrice, scaleAmount, toTodayPesos } from "../../costos/domain/rules.ts";
import type { CostSettings, IsoDate, IsoMonth } from "../../costos/domain/types.ts";
import type { Sexo } from "../../../../types/ternero.ts";
import { feedingSpans, type DietChangeInput, type PenMoveInput } from "./feeding.ts";
import { milkLitersPerDay } from "./milk.ts";
import { DAY_MS, isoDateOf, nextMidnight, stagesOf, toMs, type CalfDates, type Stage, type StageSpan } from "./timeline.ts";

// Real cost of one animal (spec 026, D-01, D-02, D-07, R-01 to R-03): each
// piece of a day is valued with the price valid that day, and each month is
// brought to pesos of the last month with CPI.

export interface DoseInput {
  at: string;
  drug: string;
  dose: string;
  /** Last known weight; null uses the reference weight of its age (025, D-11). */
  weightKg: number | null;
}

export interface AnimalCostInput {
  sex: Sexo;
  dates: CalfDates;
  doses: readonly DoseInput[];
  feeding: { moves: readonly PenMoveInput[]; changesByPen: Readonly<Record<number, readonly DietChangeInput[]>> };
}

export type CostItem = "milk" | "health" | "diet";

/** What was spent on one farm day, in one stage and on one item (D-12). */
export interface Spend {
  date: IsoDate;
  stage: Stage;
  item: CostItem;
  amount: number;
}

/** Why an amount is missing (D-07): never added as $0. */
export type IncompleteReason = "milk-price" | "dose" | "diet-unknown" | "diet-price";
const REASON_ORDER: readonly IncompleteReason[] = ["milk-price", "dose", "diet-unknown", "diet-price"];

export interface StageCost extends StageSpan {
  days: number;
  /** Null when incomplete; 0 when the stage has none of it. */
  milk: number | null;
  health: number | null;
  diet: number | null;
  total: number | null;
}

export interface AnimalCost {
  stages: StageCost[];
  total: number | null;
  /** R-03; months without CPI stay as they are and are listed. */
  adjusted: { value: number | null; missingMonths: IsoMonth[] };
  /** Nominal spending of each farm day, of the parts that could be valued (D-08). */
  daily: Readonly<Record<IsoDate, number>>;
  /** The same spending, with its stage and item, for the production summary (D-12). */
  spending: readonly Spend[];
  notes: { estimatedDoses: number; cpiApproximated: boolean; incomplete: IncompleteReason[] };
}

const cents = (amount: number) => Math.round(amount * 100) / 100;
const sumOrNull = (values: readonly (number | null)[]) =>
  values.some((v) => v === null) ? null : cents((values as number[]).reduce((s, v) => s + v, 0));

/** Splits [start, end) at farm midnights and at the given extra cuts. */
function pieces(start: number, end: number, cutsEvery?: { from: number; step: number }): [number, number][] {
  const out: [number, number][] = [];
  for (let from = start; from < end; ) {
    let to = Math.min(end, nextMidnight(from));
    if (cutsEvery) to = Math.min(to, cutsEvery.from + (Math.floor((from - cutsEvery.from) / cutsEvery.step) + 1) * cutsEvery.step);
    out.push([from, to]);
    from = to;
  }
  return out;
}

class Ledger {
  readonly byDay: Record<IsoDate, number> = {};
  readonly spending: Spend[] = [];
  readonly incomplete = new Set<IncompleteReason>();
  cpiApproximated = false;

  add(date: IsoDate, amount: number, stage: Stage, item: CostItem) {
    this.byDay[date] = (this.byDay[date] ?? 0) + amount;
    this.spending.push({ date, stage, item, amount });
  }

  byMonth(): [IsoMonth, number][] {
    const months = new Map<IsoMonth, number>();
    for (const [date, amount] of Object.entries(this.byDay)) months.set(date.slice(0, 7), (months.get(date.slice(0, 7)) ?? 0) + amount);
    return [...months].sort(([a], [b]) => a.localeCompare(b));
  }
}

function milkCost(span: StageSpan, sex: Sexo, settings: CostSettings, ledger: Ledger): number | null {
  let total = 0;
  for (const [from, to] of pieces(span.start, span.end, { from: span.start, step: 7 * DAY_MS })) {
    const liters = milkLitersPerDay(sex, Math.floor((from - span.start) / (7 * DAY_MS)) + 1) * ((to - from) / DAY_MS);
    if (liters === 0) continue;
    const date = isoDateOf(from);
    const price = resolvePrice(settings.milk, date, settings.cpi, scaleAmount);
    if (!price) {
      ledger.incomplete.add("milk-price");
      return null;
    }
    ledger.cpiApproximated ||= price.cpiApproximated;
    ledger.add(date, liters * price.value, span.stage, "milk");
    total += liters * price.value;
  }
  return cents(total);
}

function dietCost(span: StageSpan, input: AnimalCostInput, settings: CostSettings, ledger: Ledger): number | null {
  const { spans, uncoveredMs } = feedingSpans(input.feeding.moves, input.feeding.changesByPen, span.start, span.end);
  if (uncoveredMs > 0) {
    ledger.incomplete.add("diet-unknown");
    return null;
  }
  const pricesOf = (dietId: string | null) => settings.diets.find((d) => d.dietId === dietId)?.prices ?? [];
  const generic = pricesOf(genericDietId(settings.dietBasis));
  let total = 0;
  for (const feeding of spans) {
    for (const [from, to] of pieces(feeding.start, feeding.end)) {
      const date = isoDateOf(from);
      const price = resolvePrice(pricesOf(feeding.dietId), date, settings.cpi, scaleAmount) ?? resolvePrice(generic, date, settings.cpi, scaleAmount);
      if (!price) {
        ledger.incomplete.add("diet-price");
        return null;
      }
      ledger.cpiApproximated ||= price.cpiApproximated;
      const amount = feeding.kg * ((to - from) / DAY_MS) * price.value;
      ledger.add(date, amount, span.stage, "diet");
      total += amount;
    }
  }
  return cents(total);
}

/** Health per stage: the doses given (025, D-03), each in the stage it was given. */
function healthCosts(stages: readonly StageSpan[], input: AnimalCostInput, settings: CostSettings, ledger: Ledger) {
  const perStage: (number | null)[] = stages.map(() => 0);
  const birthDay = toMs(`${isoDateOf(toMs(input.dates.birth))}T00:00:00`);
  const given = input.doses
    .map((dose) => ({ dose, ms: toMs(dose.at) }))
    .filter(({ ms }) => ms >= stages[0].start && ms <= stages[stages.length - 1].end);
  const applied: AppliedDose[] = given.map(({ dose, ms }) => ({
    drug: dose.drug,
    dose: dose.dose,
    givenOn: isoDateOf(ms),
    weightKg: dose.weightKg,
    ageDays: Math.round((toMs(`${isoDateOf(ms)}T00:00:00`) - birthDay) / DAY_MS),
  }));
  const valued = valueDoses(settings.drugs, applied, settings.cpi);
  const stageOf = (ms: number) => stages.reduce((found, s, i) => (s.start <= ms ? i : found), 0);
  if (valued.total === null) {
    ledger.incomplete.add("dose");
    given.forEach(({ ms }) => (perStage[stageOf(ms)] = null));
    return { perStage, estimated: 0 };
  }
  valued.items.forEach((item, i) => {
    if (!("amount" in item)) return;
    const index = stageOf(given[i].ms);
    if (item.kind === "priced") ledger.cpiApproximated ||= item.cpiApproximated;
    ledger.add(applied[i].givenOn, item.amount, stages[index].stage, "health");
    perStage[index] = cents((perStage[index] as number) + item.amount);
  });
  return { perStage, estimated: valued.estimated };
}

/** Null when the dates do not make a timeline (D-07). */
export function animalCost(input: AnimalCostInput, settings: CostSettings, now: number): AnimalCost | null {
  const spans = stagesOf(input.dates, now);
  if (!spans) return null;
  const ledger = new Ledger();
  const health = healthCosts(spans, input, settings, ledger);

  const stages: StageCost[] = spans.map((span, i) => {
    const milk = span.stage === "GUACHERA" ? milkCost(span, input.sex, settings, ledger) : 0;
    const diet = span.stage === "RECRIA" ? dietCost(span, input, settings, ledger) : 0;
    const healthCost = health.perStage[i];
    return { ...span, days: (span.end - span.start) / DAY_MS, milk, health: healthCost, diet, total: sumOrNull([milk, healthCost, diet]) };
  });

  const total = sumOrNull(stages.map((s) => s.total));
  const missingMonths: IsoMonth[] = [];
  let adjusted = 0;
  for (const [month, amount] of ledger.byMonth()) {
    const pesos = toTodayPesos(amount, month, settings.cpi);
    if (!pesos.adjusted) missingMonths.push(month);
    adjusted += pesos.value;
  }
  return {
    stages,
    total,
    adjusted: { value: total === null ? null : cents(adjusted), missingMonths },
    daily: ledger.byDay,
    spending: ledger.spending,
    notes: { estimatedDoses: health.estimated, cpiApproximated: ledger.cpiApproximated, incomplete: REASON_ORDER.filter((r) => ledger.incomplete.has(r)) },
  };
}
