import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AnimalCost } from "./animalCost.ts";
import { periodSpending } from "./periodSummary.ts";
import { toMs } from "./timeline.ts";

const at = (date: string) => toMs(`${date}T00:00:00`);

/** An animal on the farm from `from` to `to`, spending `perDay` each day. */
function animal(sex: "H" | "M", from: string, to: string, perDay: number, complete = true) {
  const daily: Record<string, number> = {};
  for (let ms = at(from); ms < at(to); ms += 86_400_000) daily[new Date(ms - 3 * 3_600_000).toISOString().slice(0, 10)] = perDay;
  const cost = {
    stages: [{ stage: "GUACHERA", start: at(from), end: at(to), endedBy: "today", days: 0, milk: 0, health: 0, diet: 0, total: 0 }],
    total: complete ? 1 : null,
    adjusted: { value: null, missingMonths: [] },
    notes: { estimatedDoses: 0, cpiApproximated: false, incomplete: [] },
    daily,
  } as AnimalCost;
  return { sex, cost };
}

describe("gasto del período por sexo (D-08, AC-10)", () => {
  const window = { from: at("2026-12-01"), to: at("2026-12-11") };

  it("suma solo los días del período y promedia por animal presente", () => {
    const summary = periodSpending(
      [
        animal("H", "2026-11-20", "2026-12-21", 100), // 10 days inside
        animal("H", "2026-12-06", "2026-12-21", 100), // 5 days inside
        animal("M", "2026-11-01", "2026-12-03", 50), // 2 days inside
        animal("M", "2026-10-01", "2026-11-01", 50), // gone before the period
      ],
      window,
    );
    assert.deepEqual(summary.H, { total: 1_500, animals: 2, average: 750 });
    assert.deepEqual(summary.M, { total: 100, animals: 1, average: 100 });
    assert.deepEqual(summary.all, { total: 1_600, animals: 3, average: 1_600 / 3 });
    assert.equal(summary.incomplete, 0);
  });

  it("los animales incompletos no se suman y se cuentan aparte (D-07)", () => {
    const summary = periodSpending([animal("H", "2026-12-01", "2026-12-21", 100), animal("H", "2026-12-01", "2026-12-21", 100, false)], window);
    assert.deepEqual(summary.H, { total: 1_000, animals: 1, average: 1_000 });
    assert.equal(summary.incomplete, 1);
  });

  it("sin animales en el período no divide", () => {
    const summary = periodSpending([], window);
    assert.deepEqual(summary.M, { total: 0, animals: 0, average: null });
  });
});
