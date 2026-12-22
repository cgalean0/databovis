import type { AnimalCost, CostItem } from "./animalCost.ts";
import { isoDateOf, toMs, type Stage } from "./timeline.ts";

// Production of a period (spec 026, D-12): the 008 card computed with the cost
// of each animal and the 025 prices. Keeps the rules of the 008 (D-003, D-006
// to D-008) and adds Recría.

export type ItemAmounts = Record<CostItem, number>;
export type StageAmounts = ItemAmounts & { total: number };

export interface ExitCost {
  count: number;
  /** Null without exits: nothing to divide (008, D-003). */
  perCalf: number | null;
}

export interface ProductionSummary {
  /** Spending on the days of the period (008, D-006). Nominal. */
  byStage: Record<Stage, StageAmounts>;
  byItem: ItemAmounts;
  total: number;
  /** Animals on the farm in the period left out because some amount is missing (D-07). */
  incomplete: number;
  /**
   * Animals that died in the period, with all they cost since birth; not added to the total (008, D-007, D-008).
   * `count` has every death; `incomplete` of them have a missing amount and are left out of the loss (D-07).
   */
  deaths: { count: number; incomplete: number; loss: number; average: number | null };
  /** Pre-parto and Guachera over the Guachera exits; Recría over the Recría exits (008, D-003). */
  exits: { guachera: ExitCost; recria: ExitCost };
}

const STAGES: readonly Stage[] = ["PREPARTO", "GUACHERA", "RECRIA"];
const cents = (amount: number) => Math.round(amount * 100) / 100;
const exitCost = (cost: number, count: number): ExitCost => ({ count, perCalf: count ? cents(cost / count) : null });

/** `window` in epoch ms, [from, to); days count as in the period spending (D-08). */
export function productionSummary(
  animals: readonly { cost: AnimalCost | null; guacheraExitedAt: string | null }[],
  window: { from: number; to: number },
): ProductionSummary {
  const fromDay = isoDateOf(window.from);
  const lastDay = isoDateOf(window.to - 1);
  const inWindow = (ms: number) => ms >= window.from && ms < window.to;
  const byStage = Object.fromEntries(STAGES.map((s) => [s, { milk: 0, health: 0, diet: 0, total: 0 }])) as Record<Stage, StageAmounts>;
  let incomplete = 0;
  const deaths = { count: 0, incomplete: 0, loss: 0 };
  const diedInWindow = (cost: AnimalCost) => {
    const last = cost.stages[cost.stages.length - 1];
    return last?.endedBy === "death" && inWindow(last.end);
  };
  const exits = { guachera: 0, recria: 0 };

  for (const { cost, guacheraExitedAt } of animals) {
    const present = cost?.stages.some((s) => s.start < window.to && s.end > window.from) ?? true;
    if (!present) continue;
    if (!cost || cost.total === null) {
      incomplete++;
      if (cost && diedInWindow(cost)) {
        deaths.count++;
        deaths.incomplete++;
      }
      continue;
    }
    for (const { date, stage, item, amount } of cost.spending) {
      if (date < fromDay || date > lastDay) continue;
      byStage[stage][item] += amount;
      byStage[stage].total += amount;
    }
    const last = cost.stages[cost.stages.length - 1];
    if (diedInWindow(cost)) {
      deaths.count++;
      deaths.loss += cost.total;
    }
    if (last.stage === "RECRIA" && last.endedBy === "exit" && inWindow(last.end)) exits.recria++;
    if (guacheraExitedAt && inWindow(toMs(guacheraExitedAt))) exits.guachera++;
  }

  for (const s of STAGES) for (const k of ["milk", "health", "diet", "total"] as const) byStage[s][k] = cents(byStage[s][k]);
  const item = (k: CostItem) => cents(STAGES.reduce((sum, s) => sum + byStage[s][k], 0));
  return {
    byStage,
    byItem: { milk: item("milk"), health: item("health"), diet: item("diet") },
    total: cents(STAGES.reduce((sum, s) => sum + byStage[s].total, 0)),
    incomplete,
    deaths: { ...deaths, loss: cents(deaths.loss), average: deaths.count > deaths.incomplete ? cents(deaths.loss / (deaths.count - deaths.incomplete)) : null },
    exits: {
      guachera: exitCost(byStage.PREPARTO.total + byStage.GUACHERA.total, exits.guachera),
      recria: exitCost(byStage.RECRIA.total, exits.recria),
    },
  };
}
