import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AnimalCost, StageCost } from "./animalCost.ts";
import { stageSummary } from "./stageSummary.ts";

const stage = (s: StageCost["stage"], days: number, milk: number | null, health: number | null, diet: number | null): StageCost => ({
  stage: s, start: 0, end: 0, endedBy: "next", days, milk, health, diet,
  total: milk === null || health === null || diet === null ? null : milk + health + diet,
});
const animal = (...stages: StageCost[]) => ({ stages }) as AnimalCost;

describe("costo por etapa (026, D-10)", () => {
  const summary = stageSummary([
    animal(stage("PREPARTO", 0.2, 0, 300, 0), stage("GUACHERA", 56, 100_000, 20_000, 0), stage("RECRIA", 30, 0, 0, 60_000)),
    animal(stage("PREPARTO", 0.1, 0, 100, 0), stage("GUACHERA", 20, 40_000, 0, 0)),
    animal(stage("PREPARTO", 0.3, 0, 0, 0), stage("GUACHERA", 10, null, 0, 0)),
    null,
  ]);
  const by = Object.fromEntries(summary.map((s) => [s.stage, s]));

  it("suma cada etapa por separado, con su leche, sanidad y dieta", () => {
    assert.deepEqual(summary.map((s) => s.stage), ["PREPARTO", "GUACHERA", "RECRIA"]);
    assert.deepEqual([by.GUACHERA.total, by.GUACHERA.milk, by.GUACHERA.health, by.GUACHERA.diet], [160_000, 140_000, 20_000, 0]);
    assert.deepEqual([by.RECRIA.total, by.RECRIA.diet], [60_000, 60_000]);
  });

  it("promedia por animal y por día de la etapa", () => {
    assert.equal(by.GUACHERA.animals, 2);
    assert.equal(by.GUACHERA.perAnimal, 80_000);
    assert.equal(by.GUACHERA.perDay, 160_000 / 76);
    assert.equal(by.PREPARTO.perAnimal, 400 / 3);
  });

  it("deja afuera las etapas incompletas y las cuenta", () => {
    assert.equal(by.GUACHERA.incomplete, 1);
    assert.equal(by.PREPARTO.incomplete, 0);
  });

  it("una etapa sin animales no divide por cero", () => {
    const [, , recria] = stageSummary([animal(stage("PREPARTO", 1, 0, 0, 0))]);
    assert.deepEqual([recria.animals, recria.perAnimal, recria.perDay], [0, null, null]);
  });
});
