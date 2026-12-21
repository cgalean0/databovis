import type { AnimalCost } from "./animalCost.ts";
import type { Stage } from "./timeline.ts";

// What each stage costs across the herd (spec 026, D-10): Preparto, Guachera
// and Recría apart, split into milk, health and diet.

export interface StageSummary {
  stage: Stage;
  /** Animals that went through the stage with every amount known. */
  animals: number;
  days: number;
  total: number;
  milk: number;
  health: number;
  diet: number;
  /** Null when no animal went through it. */
  perAnimal: number | null;
  perDay: number | null;
  /** Stays left out because some amount is missing (D-07). */
  incomplete: number;
}

const STAGES: readonly Stage[] = ["PREPARTO", "GUACHERA", "RECRIA"];

export function stageSummary(costs: readonly (AnimalCost | null)[]): StageSummary[] {
  const acc = new Map(STAGES.map((stage) => [stage, { stage, animals: 0, days: 0, total: 0, milk: 0, health: 0, diet: 0, incomplete: 0 }]));
  for (const cost of costs) {
    for (const s of cost?.stages ?? []) {
      const a = acc.get(s.stage)!;
      if (s.total === null) {
        a.incomplete++;
        continue;
      }
      a.animals++;
      a.days += s.days;
      a.total += s.total;
      a.milk += s.milk ?? 0;
      a.health += s.health ?? 0;
      a.diet += s.diet ?? 0;
    }
  }
  return STAGES.map((stage) => {
    const a = acc.get(stage)!;
    return { ...a, perAnimal: a.animals ? a.total / a.animals : null, perDay: a.days > 0 ? a.total / a.days : null };
  });
}
