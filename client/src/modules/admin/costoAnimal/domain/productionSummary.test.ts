import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AnimalCost, CostItem, Spend, StageCost } from "./animalCost.ts";
import { productionSummary } from "./productionSummary.ts";
import { toMs, type Stage, type StageEnd } from "./timeline.ts";

// December 2026: [Dec 1, Jan 1).
const WINDOW = { from: toMs("2026-12-01T00:00:00"), to: toMs("2027-01-01T00:00:00") };
const span = (stage: Stage, start: string, end: string, endedBy: StageEnd = "next") =>
  ({ stage, start: toMs(start), end: toMs(end), endedBy }) as StageCost;
const spend = (date: string, stage: Stage, item: CostItem, amount: number): Spend => ({ date, stage, item, amount });
const animal = (stages: StageCost[], spending: Spend[], total: number | null = spending.reduce((s, x) => s + x.amount, 0)) =>
  ({ stages, spending, total }) as unknown as AnimalCost;

/** In Guachera since Nov 20, entered Recría on Dec 10 and is still there. */
const inRecria = animal(
  [span("PREPARTO", "2026-11-19T08:00:00", "2026-11-20T00:00:00"), span("GUACHERA", "2026-11-20T00:00:00", "2026-12-10T00:00:00"), span("RECRIA", "2026-12-10T00:00:00", "2026-12-31T12:00:00", "today")],
  [spend("2026-11-19", "PREPARTO", "health", 500), spend("2026-11-25", "GUACHERA", "milk", 9_000), spend("2026-12-05", "GUACHERA", "milk", 3_000), spend("2026-12-06", "GUACHERA", "health", 1_000), spend("2026-12-15", "RECRIA", "diet", 2_000)],
);
/** Born on Dec 2, died in Guachera on Dec 20. */
const died = animal(
  [span("PREPARTO", "2026-12-02T08:00:00", "2026-12-03T00:00:00"), span("GUACHERA", "2026-12-03T00:00:00", "2026-12-20T00:00:00", "death")],
  [spend("2026-12-02", "PREPARTO", "health", 300), spend("2026-12-10", "GUACHERA", "milk", 4_000)],
);
/** Left Recría in October: not on the farm in December. */
const gone = animal([span("RECRIA", "2026-09-01T00:00:00", "2026-10-01T00:00:00", "exit")], [spend("2026-09-10", "RECRIA", "diet", 7_000)]);
/** Left Recría on Dec 28. */
const exited = animal([span("RECRIA", "2026-11-01T00:00:00", "2026-12-28T00:00:00", "exit")], [spend("2026-12-27", "RECRIA", "diet", 1_000)]);

describe("producción del período con el costo por animal (026, D-12)", () => {
  const summary = productionSummary(
    [
      { cost: inRecria, guacheraExitedAt: "2026-12-09T18:00:00" },
      { cost: died, guacheraExitedAt: null },
      { cost: gone, guacheraExitedAt: null },
      { cost: exited, guacheraExitedAt: null },
      { cost: animal([span("GUACHERA", "2026-12-01T00:00:00", "2026-12-31T00:00:00", "today")], [], null), guacheraExitedAt: null },
      { cost: animal([span("GUACHERA", "2026-11-01T00:00:00", "2026-12-05T00:00:00", "death")], [], null), guacheraExitedAt: null },
    ],
    WINDOW,
  );

  it("suma solo los días del período, por etapa y por rubro (D-006)", () => {
    assert.deepEqual(summary.byStage.PREPARTO, { milk: 0, health: 300, diet: 0, total: 300 });
    assert.deepEqual(summary.byStage.GUACHERA, { milk: 7_000, health: 1_000, diet: 0, total: 8_000 });
    assert.deepEqual(summary.byStage.RECRIA, { milk: 0, health: 0, diet: 3_000, total: 3_000 });
    assert.deepEqual(summary.byItem, { milk: 7_000, health: 1_300, diet: 3_000 });
    assert.equal(summary.total, 11_300);
  });

  it("cuenta aparte a los animales con importes incompletos (D-07)", () => {
    assert.equal(summary.incomplete, 2);
  });

  it("la pérdida por mortalidad es todo lo que costó el muerto, sin sumarse al período (D-007, D-008)", () => {
    // A death with a missing amount still counts as a death, but its loss is not added (D-07).
    assert.deepEqual(summary.deaths, { count: 2, incomplete: 1, loss: 4_300, average: 4_300 });
  });

  it("divide el costo de cada etapa por los egresos de esa etapa (D-003)", () => {
    assert.deepEqual(summary.exits.guachera, { count: 1, perCalf: 8_300 });
    assert.deepEqual(summary.exits.recria, { count: 1, perCalf: 3_000 });
  });

  it("sin egresos ni muertes no divide", () => {
    const empty = productionSummary([{ cost: inRecria, guacheraExitedAt: "2026-11-30T23:00:00" }], { from: toMs("2026-12-20T00:00:00"), to: WINDOW.to });
    assert.deepEqual(empty.exits.guachera, { count: 0, perCalf: null });
    assert.deepEqual(empty.deaths, { count: 0, incomplete: 0, loss: 0, average: null });
  });
});
