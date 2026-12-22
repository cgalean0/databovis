import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seedCostSettings } from "../../costos/data/seed.ts";
import type { CostSettings } from "../../costos/domain/types.ts";
import { animalCost, type AnimalCostInput } from "./animalCost.ts";
import { toMs } from "./timeline.ts";

const NOW = toMs("2026-12-21T00:00:00");
const settingsWith = (patch: Partial<CostSettings>): CostSettings => ({
  version: 2, milk: [], drugs: [], dietBasis: "TAL_CUAL", diets: [], cpi: [], changes: [], ...patch,
});
const NO_FEEDING = { moves: [], changesByPen: {} };
const near = (actual: number | null | undefined, expected: number) =>
  assert.ok(actual != null && Math.abs(actual - expected) < 0.015, `${actual} ≠ ${expected}`);

describe("costo real de un animal", () => {
  it("reproduce la ternera de la guía de costos, nominal y ajustada (docs/guia-costos-ternero.md §6)", () => {
    const input: AnimalCostInput = {
      sex: "H",
      dates: { birth: "2026-09-28T08:00:00", admittedAt: "2026-09-29T00:00:00", recriaAdmittedAt: "2026-11-24T00:00:00", recriaExitedAt: null, deathAt: null },
      doses: [
        { at: "2026-09-28T08:30:00", drug: "NIKETAMIDA", dose: "2 ml", weightKg: null },
        { at: "2026-09-28T08:30:00", drug: "DEXA", dose: "1 ml", weightKg: null },
        { at: "2026-10-20T10:00:00", drug: "Florfenicol", dose: "2 ml / 15 kg", weightKg: null },
      ],
      feeding: { moves: [{ at: "2026-11-24T00:00:00", penNumber: 1 }], changesByPen: { 1: [{ at: "2026-11-01T00:00:00", dietId: "sin-precio", kg: 5 }] } },
    };
    // The guide predates D-13 and priced the generic diet per kg of dry matter.
    const cost = animalCost(input, { ...seedCostSettings(), dietBasis: "MS" }, NOW);
    assert.ok(cost);
    const sum = (key: "milk" | "health" | "diet") => cost.stages.reduce((s, st) => s + (st[key] ?? 0), 0);
    near(sum("milk"), 170_443.09);
    near(sum("health"), 3_681.63);
    near(sum("diet"), 44_962.86);
    near(cost.total, 219_087.58);
    near(cost.adjusted.value, 224_330.64);
    // M-02: November and December carry an estimated CPI, and every preloaded drug has a price.
    assert.deepEqual(cost.adjusted.missingMonths, []);
    assert.equal(cost.notes.estimatedDoses, 0);
    assert.equal(cost.notes.cpiApproximated, true);
    assert.deepEqual(cost.notes.incomplete, []);
    // D-12: each day's spending keeps its stage and item, and adds up to the stage amounts.
    const of = (stage: string, item: string) => cost.spending.filter((x) => x.stage === stage && x.item === item).reduce((s, x) => s + x.amount, 0);
    for (const st of cost.stages) {
      near(of(st.stage, "milk"), st.milk ?? 0);
      near(of(st.stage, "health"), st.health ?? 0);
      near(of(st.stage, "diet"), st.diet ?? 0);
    }
    assert.ok(cost.spending.some((x) => x.stage === "PREPARTO" && x.item === "health" && x.date === "2026-09-28"));
  });

  it("cada día usa el precio vigente ese día (AC-05)", () => {
    const settings = settingsWith({ milk: [{ validFrom: "2026-01-01", value: 100 }, { validFrom: "2026-01-11", value: 200 }] });
    const cost = animalCost({
      sex: "H",
      dates: { birth: "2025-12-31T20:00:00", admittedAt: "2026-01-01T00:00:00", recriaAdmittedAt: null, recriaExitedAt: null, deathAt: null },
      doses: [],
      feeding: NO_FEEDING,
    }, settings, toMs("2026-01-21T00:00:00"));
    // Jan 1–10: 40 L at $100. Jan 11–20: 4 days of 4 L and 6 days of 6 L at $200.
    near(cost?.stages[1].milk, 4_000 + 10_400);
    // D-08: the spending of each day, for the period summary.
    near(cost?.daily["2026-01-01"], 400);
    near(cost?.daily["2026-01-20"], 1_200);
    near(Object.values(cost?.daily ?? {}).reduce((sum, v) => sum + v, 0), 14_400);
  });

  it("un animal muerto cuesta hasta su muerte (AC-02)", () => {
    const settings = settingsWith({ milk: [{ validFrom: "2026-01-01", value: 100 }] });
    const cost = animalCost({
      sex: "H",
      dates: { birth: "2025-12-31T20:00:00", admittedAt: "2026-01-01T00:00:00", recriaAdmittedAt: null, recriaExitedAt: null, deathAt: "2026-01-03T12:00:00" },
      doses: [],
      feeding: NO_FEEDING,
    }, settings, NOW);
    assert.equal(cost?.stages[1].endedBy, "death");
    near(cost?.stages[1].milk, 2.5 * 4 * 100);
  });

  it("un precio o un IPC faltante deja el importe incompleto, no en $0 (AC-07)", () => {
    const cost = animalCost({
      sex: "M",
      dates: { birth: "2026-11-01T08:00:00", admittedAt: "2026-11-02T00:00:00", recriaAdmittedAt: "2026-11-10T00:00:00", recriaExitedAt: null, deathAt: null },
      doses: [{ at: "2026-11-05T10:00:00", drug: "Desconocido", dose: "1 ml", weightKg: null }],
      feeding: NO_FEEDING,
    }, settingsWith({}), NOW);
    assert.ok(cost);
    assert.equal(cost.stages[1].milk, null);
    assert.equal(cost.stages[1].health, null);
    assert.equal(cost.stages[2].diet, null);
    assert.equal(cost.total, null);
    assert.equal(cost.adjusted.value, null);
    assert.deepEqual(cost.notes.incomplete, ["milk-price", "dose", "diet-unknown"]);
  });

  it("sin fechas coherentes no hay costo", () => {
    const cost = animalCost({
      sex: "H",
      dates: { birth: "2026-11-02T08:00:00", admittedAt: "2026-11-01T00:00:00", recriaAdmittedAt: null, recriaExitedAt: null, deathAt: null },
      doses: [],
      feeding: NO_FEEDING,
    }, settingsWith({}), NOW);
    assert.equal(cost, null);
  });
});
