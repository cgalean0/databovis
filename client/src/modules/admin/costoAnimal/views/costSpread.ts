import { formatAnimalId } from "../../../../utils/ids.ts";
import type { AnimalRecord } from "../data/costRecords.ts";
import type { AnimalCost } from "../domain/animalCost.ts";
import type { Sexo } from "../../../../types/ternero.ts";
import type { SexFilter } from "./presenters.ts";

// How the animal costs spread by sex (spec 026, D-09): the extremes and the
// histogram ranges, instead of a list of animals. Tested with node --test.

export interface LabelledTotal {
  label: string;
  sex: Sexo;
  total: number;
  /** Total over the days of life (at least one, so a newborn does not blow up). */
  perDay: number;
}

/**
 * Complete totals of one sex (or all); the incomplete ones are only counted (D-07).
 * Calves still in Pre-parto are left out: they have no cost yet, so they would read as "the cheapest".
 */
export function sexTotals(records: readonly AnimalRecord[], costs: ReadonlyMap<string, AnimalCost | null>, sex: SexFilter) {
  const values: LabelledTotal[] = [];
  let incomplete = 0;
  for (const r of records) {
    if (r.status === "EN_PREPARTO" || (sex !== "TODOS" && r.input.sex !== sex)) continue;
    const cost = costs.get(r.id);
    const total = cost?.total ?? null;
    if (!cost || total === null) {
      incomplete++;
      continue;
    }
    const days = cost.stages.reduce((sum, s) => sum + s.days, 0);
    values.push({ label: formatAnimalId(r.caravana ?? r.senasaId), sex: r.input.sex, total, perDay: Math.round((total / Math.max(1, days)) * 100) / 100 });
  }
  return { values, incomplete };
}

/** The costs behind the charts: one sex (or all), without the calves still in Pre-parto. */
export function sexCosts(records: readonly AnimalRecord[], costs: ReadonlyMap<string, AnimalCost | null>, sex: SexFilter): (AnimalCost | null)[] {
  return records.filter((r) => r.status !== "EN_PREPARTO" && (sex === "TODOS" || r.input.sex === sex)).map((r) => costs.get(r.id) ?? null);
}

export type Extremes = { max: LabelledTotal; min: LabelledTotal } | null;

/** The animal that cost the most and the one that cost the least, by sex. */
export function costExtremes(records: readonly AnimalRecord[], costs: ReadonlyMap<string, AnimalCost | null>): { H: Extremes; M: Extremes } {
  const of = (sex: "H" | "M"): Extremes => {
    const { values } = sexTotals(records, costs, sex);
    if (values.length === 0) return null;
    return values.reduce((acc, v) => ({ max: v.total > acc.max.total ? v : acc.max, min: v.total < acc.min.total ? v : acc.min }), { max: values[0], min: values[0] });
  };
  return { H: of("H"), M: of("M") };
}

export interface HistogramBin {
  from: number;
  to: number;
  count: number;
  /** The count split by sex, for the bars stacked in pink and blue. */
  H: number;
  M: number;
  /** Share of the animals in the chart, rounded to one decimal. */
  pct: number;
}

/** 1, 2, 2.5 or 5 times a power of ten: ranges an admin reads at a glance. */
function niceStep(span: number, targetBins: number): number {
  const raw = Math.max(span / targetBins, 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) as number) * power;
}

/** Ranges of cost [from, to) with how many animals of each sex fall in each, from the cheapest range to the most expensive. */
export function costHistogram(items: readonly { value: number; sex: Sexo }[], targetBins = 12): { bins: HistogramBin[]; step: number } {
  if (items.length === 0) return { bins: [], step: 0 };
  const values = items.map((i) => i.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = niceStep(max - min, targetBins);
  const start = Math.floor(min / step) * step;
  const count = Math.floor((max - start) / step) + 1;
  const bins: HistogramBin[] = Array.from({ length: count }, (_, i) => ({ from: start + i * step, to: start + (i + 1) * step, count: 0, H: 0, M: 0, pct: 0 }));
  for (const { value, sex } of items) {
    const bin = bins[Math.min(count - 1, Math.floor((value - start) / step))];
    bin.count++;
    bin[sex]++;
  }
  for (const b of bins) b.pct = Math.round((b.count / values.length) * 1000) / 10;
  return { bins, step };
}
