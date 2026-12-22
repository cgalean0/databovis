import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AnimalRecord } from "../data/costRecords.ts";
import type { AnimalCost } from "../domain/animalCost.ts";
import { costExtremes, costHistogram, sexCosts, sexTotals } from "./costSpread.ts";

const record = (id: string, sex: "H" | "M", caravana: string | null = null, status: AnimalRecord["status"] = "EN_GUACHERA"): AnimalRecord => ({
  id, caravana, senasaId: `AR${id}`, status, guacheraExitedAt: null,
  input: { sex, dates: { birth: "", admittedAt: null, recriaAdmittedAt: null, recriaExitedAt: null, deathAt: null }, doses: [], feeding: { moves: [], changesByPen: {} } },
});
const cost = (total: number | null, days = 10) => ({ total, stages: [{ days: days / 2 }, { days: days / 2 }] }) as AnimalCost;

const RECORDS = [record("1", "H", "00012345"), record("2", "H"), record("3", "M"), record("4", "H"), record("5", "M"), record("6", "H", null, "EN_PREPARTO")];
const COSTS = new Map<string, AnimalCost | null>([["1", cost(300)], ["2", cost(100, 0.25)], ["3", cost(50)], ["4", cost(null)], ["5", null], ["6", cost(0)]]);

describe("costos por sexo (026, D-09)", () => {
  it("separa los totales completos, cuenta los incompletos y deja afuera a los de Pre-parto", () => {
    const totals = sexTotals(RECORDS, COSTS, "H");
    assert.deepEqual(totals.values.map((v) => v.total), [300, 100]);
    assert.equal(totals.incomplete, 1);
    assert.equal(sexTotals(RECORDS, COSTS, "TODOS").values.length, 3);
  });

  it("muestra el que más costó y el que menos de cada sexo", () => {
    const extremes = costExtremes(RECORDS, COSTS);
    assert.deepEqual([extremes.H?.max.label, extremes.H?.max.total, extremes.H?.min.label, extremes.H?.min.total], ["12345", 300, "AR2", 100]);
    assert.deepEqual([extremes.M?.max.label, extremes.M?.min.label], ["AR3", "AR3"]);
  });

  it("calcula el costo por día de vida, con un día como mínimo", () => {
    const { values } = sexTotals(RECORDS, COSTS, "H");
    assert.deepEqual(values.map((v) => [v.perDay, v.sex]), [[30, "H"], [100, "H"]]);
  });

  it("da los costos de un sexo sin los de Pre-parto, para el resumen por etapa", () => {
    assert.deepEqual(sexCosts(RECORDS, COSTS, "H").map((c) => c?.total ?? null), [300, 100, null]);
    assert.equal(sexCosts(RECORDS, COSTS, "TODOS").length, 5);
  });

  it("sin animales completos no hay extremos", () => {
    assert.deepEqual(costExtremes([record("9", "M")], new Map([["9", null]])).M, null);
  });
});

describe("histograma de costos (026, D-09)", () => {
  it("agrupa en rangos redondos con cantidad y porcentaje", () => {
    const items = ([[10_000, "H"], [24_000, "M"], [26_000, "H"], [49_000, "H"], [120_000, "M"]] as const).map(([value, sex]) => ({ value, sex }));
    const { bins, step } = costHistogram(items, 5);
    assert.equal(step, 25_000);
    assert.deepEqual(bins.map((b) => [b.from, b.to, b.count]), [
      [0, 25_000, 2], [25_000, 50_000, 2], [50_000, 75_000, 0], [75_000, 100_000, 0], [100_000, 125_000, 1],
    ]);
    assert.deepEqual(bins.map((b) => b.pct), [40, 40, 0, 0, 20]);
  });

  it("separa hembras y machos en cada rango", () => {
    const { bins } = costHistogram([{ value: 10, sex: "H" }, { value: 12, sex: "M" }, { value: 14, sex: "H" }], 1);
    assert.deepEqual(bins.map((b) => [b.H, b.M, b.count]), [[2, 1, 3]]);
  });

  it("un solo valor o ninguno no rompe", () => {
    assert.equal(costHistogram([{ value: 5_000, sex: "M" }]).bins.length, 1);
    assert.deepEqual(costHistogram([]).bins, []);
  });
});
