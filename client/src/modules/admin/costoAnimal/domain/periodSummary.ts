import type { Sexo } from "../../../../types/ternero.ts";
import type { AnimalCost } from "./animalCost.ts";
import { isoDateOf } from "./timeline.ts";

// Spending of a period by sex (spec 026, D-08, AC-10): what the animals cost
// on the days of the period, in total and per animal on the farm then.

export interface SexSpending {
  total: number;
  /** Animals of that sex on the farm some day of the period. */
  animals: number;
  /** Null when no animal was there: nothing to divide. */
  average: number | null;
}

export interface PeriodSpending {
  H: SexSpending;
  M: SexSpending;
  all: SexSpending;
  /** Animals left out because some amount is missing (D-07). */
  incomplete: number;
}

const cents = (amount: number) => Math.round(amount * 100) / 100;
const spending = (total: number, animals: number): SexSpending => ({ total: cents(total), animals, average: animals ? total / animals : null });

/** `window` in epoch ms, [from, to); the last day counts even when `to` is today at noon. */
export function periodSpending(
  animals: readonly { sex: Sexo; cost: AnimalCost | null }[],
  window: { from: number; to: number },
): PeriodSpending {
  const fromDay = isoDateOf(window.from);
  const lastDay = isoDateOf(window.to - 1);
  const sums = { H: { total: 0, animals: 0 }, M: { total: 0, animals: 0 } };
  let incomplete = 0;

  for (const { sex, cost } of animals) {
    const present = cost?.stages.some((s) => s.start < window.to && s.end > window.from) ?? true;
    if (!present) continue;
    if (!cost || cost.total === null) {
      incomplete++;
      continue;
    }
    const sum = sums[sex === "H" ? "H" : "M"];
    sum.animals++;
    for (const [day, amount] of Object.entries(cost.daily)) if (day >= fromDay && day <= lastDay) sum.total += amount;
  }
  return {
    H: spending(sums.H.total, sums.H.animals),
    M: spending(sums.M.total, sums.M.animals),
    all: spending(sums.H.total + sums.M.total, sums.H.animals + sums.M.animals),
    incomplete,
  };
}
