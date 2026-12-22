import type { Sexo } from "../../../../types/ternero.ts";
import type { AnimalCost } from "./animalCost.ts";
import { DAY_MS, isoDateOf } from "./timeline.ts";

// What a calf costs in each week of its life (spec 026, D-11): for every week,
// the range of the middle 80 % of the calves, the median and how many there are.

/** Farm days between two ISO dates. */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/**
 * Cost of each complete week of life: week 1 is the farm day of birth and the six after it.
 * A week the calf did not finish (today, its exit or its death fall inside it) is left out, so it does not pull the week down.
 */
export function weekCosts(cost: AnimalCost): number[] {
  if (cost.stages.length === 0) return [];
  const born = isoDateOf(cost.stages[0].start);
  const lastDay = daysBetween(born, isoDateOf(cost.stages[cost.stages.length - 1].end));
  const weeks = Array.from({ length: Math.floor(lastDay / 7) }, () => 0);
  for (const [day, amount] of Object.entries(cost.daily)) {
    const week = Math.floor(daysBetween(born, day) / 7);
    if (week >= 0 && week < weeks.length) weeks[week] += amount;
  }
  return weeks.map((w) => Math.round(w * 100) / 100);
}

/** Linear interpolation between the closest ranks; `values` need not be sorted. */
export function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (sorted.length - 1) * p;
  const below = Math.floor(at);
  const above = Math.min(sorted.length - 1, below + 1);
  return Math.round((sorted[below] + (sorted[above] - sorted[below]) * (at - below)) * 100) / 100;
}

export interface WeekBand {
  animals: number;
  /** 10th and 90th percentiles: 80 % of the calves cost between them. */
  low: number;
  median: number;
  high: number;
}

export interface WeekRow {
  /** 1-based week of life. */
  week: number;
  H: WeekBand | null;
  M: WeekBand | null;
  all: WeekBand;
}

const band = (values: number[]): WeekBand | null =>
  values.length === 0 ? null : { animals: values.length, low: percentile(values, 0.1), median: percentile(values, 0.5), high: percentile(values, 0.9) };

/** One row per week of life, while at least `minAnimals` calves finished it. Incomplete animals (D-07) are left out. */
export function weeklySummary(animals: readonly { sex: Sexo; cost: AnimalCost | null }[], minAnimals = 5): WeekRow[] {
  const perAnimal = animals.filter((a) => a.cost?.total != null).map((a) => ({ sex: a.sex, weeks: weekCosts(a.cost as AnimalCost) }));
  const rows: WeekRow[] = [];
  for (let w = 0; ; w++) {
    const inWeek = perAnimal.filter((a) => a.weeks.length > w);
    if (inWeek.length < minAnimals || inWeek.length === 0) return rows;
    const of = (sex?: Sexo) => inWeek.filter((a) => !sex || a.sex === sex).map((a) => a.weeks[w]);
    rows.push({ week: w + 1, H: band(of("H")), M: band(of("M")), all: band(of()) as WeekBand });
  }
}
