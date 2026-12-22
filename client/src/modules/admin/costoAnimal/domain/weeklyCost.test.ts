import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AnimalCost } from "./animalCost.ts";
import { toMs } from "./timeline.ts";
import { percentile, weekCosts, weeklySummary } from "./weeklyCost.ts";

/** Born on Jan 1 at 10:00, on the farm until `endDay` (Jan 1 = 0) at 08:00. */
function animal(daily: Record<string, number>, endDay: number, total: number | null = 1): AnimalCost {
  const end = toMs(`2026-01-${String(1 + endDay).padStart(2, "0")}T08:00:00`);
  return { total, daily, stages: [{ start: toMs("2026-01-01T10:00:00"), end }] } as unknown as AnimalCost;
}

describe("costo por semana de vida (026, D-11)", () => {
  it("suma cada semana desde el día que nació", () => {
    const cost = animal({ "2026-01-01": 1_000, "2026-01-03": 200, "2026-01-08": 500, "2026-01-14": 100 }, 14);
    assert.deepEqual(weekCosts(cost), [1_200, 600]);
  });

  it("solo cuenta las semanas completas", () => {
    assert.deepEqual(weekCosts(animal({ "2026-01-01": 1_000, "2026-01-09": 300 }, 10)), [1_000]);
    assert.deepEqual(weekCosts(animal({ "2026-01-01": 1_000 }, 5)), []);
  });

  it("una semana sin gastos vale 0, no se saltea", () => {
    assert.deepEqual(weekCosts(animal({ "2026-01-08": 700 }, 14)), [0, 700]);
  });

  it("el percentil interpola entre valores", () => {
    const values = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    assert.deepEqual([percentile(values, 0.1), percentile(values, 0.5), percentile(values, 0.9)], [10, 50, 90]);
    assert.equal(percentile([100, 200], 0.5), 150);
  });

  it("resume cada semana: el 80 % del medio, la mediana y cuántos terneros, por sexo", () => {
    const females = [10, 20, 30, 40, 50].map((v) => ({ sex: "H" as const, cost: animal({ "2026-01-01": v, "2026-01-08": v * 2 }, 14) }));
    const males = [100, 200].map((v) => ({ sex: "M" as const, cost: animal({ "2026-01-01": v }, 7) }));
    const rows = weeklySummary([...females, ...males, { sex: "M", cost: null }], 2);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0].H, { animals: 5, low: 14, median: 30, high: 46 });
    assert.deepEqual(rows[0].M, { animals: 2, low: 110, median: 150, high: 190 });
    assert.equal(rows[0].all.animals, 7);
    assert.equal(rows[1].M, null);
  });

  it("corta donde quedan menos terneros que el mínimo", () => {
    const one = { sex: "H" as const, cost: animal({ "2026-01-01": 5 }, 14) };
    const two = { sex: "H" as const, cost: animal({ "2026-01-01": 5 }, 7) };
    assert.equal(weeklySummary([one, two], 2).length, 1);
  });
});
