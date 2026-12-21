import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CONSUMO_HEMBRAS, CONSUMO_MACHOS } from "../../../utils/consumption.ts";
import type { MilkCalf } from "./milkOrder.ts";
import { MAX_DELAY_WEEKS, RECIBIDOR_LITERS, computeMilkOrder } from "./milkOrder.ts";
import type { GuacheraPen } from "./pens.ts";

const DAY_MS = 86_400_000;

/** An intake date that puts the calf in the given week of age today. */
function intakeInWeek(week: number): string {
  return new Date(Date.now() - ((week - 1) * 7 + 1) * DAY_MS).toISOString();
}

let seq = 0;
function calf(over: Partial<MilkCalf> & Pick<MilkCalf, "sexo" | "etapaActual">, week = 1): MilkCalf {
  seq += 1;
  return {
    id: `calf-${seq}`,
    caravana: `000${seq}`.slice(-4),
    fechaIngresoGuachera: intakeInWeek(week),
    ...over,
  };
}

function pen(id: string, name: string, calfIds: string[]): GuacheraPen {
  return {
    id,
    kind: "MACHOS",
    name,
    capacity: 12,
    animals: calfIds.length,
    calfIds,
    createdBy: "vet",
    createdAt: "2026-01-01T00:00:00Z",
  };
}

describe("computeMilkOrder", () => {
  it("is zero with no calves", () => {
    const order = computeMilkOrder({ calves: [], pens: [], delays: {} });
    assert.equal(order.perToma, 0);
    assert.equal(order.perDay, 0);
    assert.equal(order.recibidor.count, 0);
    assert.deepEqual(order.hembras, []);
    assert.deepEqual(order.machos, []);
  });

  it("gives every recibidor calf 2 L per toma, both sexes", () => {
    const order = computeMilkOrder({
      calves: [
        calf({ sexo: "H", etapaActual: "RECIBIDOR" }),
        calf({ sexo: "M", etapaActual: "RECIBIDOR" }),
        calf({ sexo: "M", etapaActual: "RECIBIDOR" }),
      ],
      pens: [],
      delays: {},
    });
    assert.equal(RECIBIDOR_LITERS, 2);
    assert.equal(order.recibidor.count, 3);
    assert.equal(order.recibidor.litersPerToma, 6);
    assert.equal(order.perToma, 6);
    assert.equal(order.perDay, 12);
  });

  it("feeds each hembra by the table of her week", () => {
    const a = calf({ sexo: "H", etapaActual: "JAULAS" }, 1);
    const b = calf({ sexo: "H", etapaActual: "TRANSICION" }, 4);
    const order = computeMilkOrder({ calves: [a, b], pens: [], delays: {} });
    assert.equal(order.hembras.length, 2);
    const rowA = order.hembras.find((r) => r.calfId === a.id)!;
    const rowB = order.hembras.find((r) => r.calfId === b.id)!;
    assert.equal(rowA.week, 1);
    assert.equal(rowA.litersPerToma, CONSUMO_HEMBRAS[1].porToma);
    assert.equal(rowB.week, 4);
    assert.equal(rowB.litersPerToma, CONSUMO_HEMBRAS[4].porToma);
    assert.equal(order.perToma, CONSUMO_HEMBRAS[1].porToma + CONSUMO_HEMBRAS[4].porToma);
    assert.equal(order.perDay, order.perToma * 2);
  });

  it("a delay moves the hembra back that many weeks, never below week 1", () => {
    const a = calf({ sexo: "H", etapaActual: "JAULAS" }, 5);
    const b = calf({ sexo: "H", etapaActual: "JAULAS" }, 2);
    const order = computeMilkOrder({ calves: [a, b], pens: [], delays: { [a.id]: 3, [b.id]: 3 } });
    const rowA = order.hembras.find((r) => r.calfId === a.id)!;
    const rowB = order.hembras.find((r) => r.calfId === b.id)!;
    assert.deepEqual([rowA.week, rowA.delay, rowA.adjustedWeek], [5, 3, 2]);
    assert.equal(rowA.litersPerToma, CONSUMO_HEMBRAS[2].porToma);
    assert.deepEqual([rowB.week, rowB.delay, rowB.adjustedWeek], [2, 3, 1]);
    assert.equal(MAX_DELAY_WEEKS, 3);
  });

  it("clamps a week past the table to its last row", () => {
    const h = calf({ sexo: "H", etapaActual: "JAULAS" }, 9);
    const m = calf({ sexo: "M", etapaActual: "CORRAL" }, 9);
    const order = computeMilkOrder({ calves: [h, m], pens: [pen("p1", "Corral 1", [m.id])], delays: {} });
    assert.equal(order.hembras[0].litersPerToma, CONSUMO_HEMBRAS[8].porToma);
    assert.equal(order.machos[0].litersPerToma, CONSUMO_MACHOS[9].porToma);
  });

  it("feeds each real pen of males by the average adjusted week of its members", () => {
    const m1 = calf({ sexo: "M", etapaActual: "CORRAL" }, 2);
    const m2 = calf({ sexo: "M", etapaActual: "CORRAL" }, 4);
    const m3 = calf({ sexo: "M", etapaActual: "CORRAL" }, 3);
    const order = computeMilkOrder({
      calves: [m1, m2, m3],
      pens: [pen("p1", "Corral A", [m1.id, m2.id]), pen("p2", "Corral B", [m3.id])],
      delays: {},
    });
    assert.equal(order.machos.length, 2);
    const a = order.machos.find((r) => r.name === "Corral A")!;
    const b = order.machos.find((r) => r.name === "Corral B")!;
    assert.equal(a.count, 2);
    assert.equal(a.adjustedWeek, 3);
    assert.equal(a.litersPerToma, CONSUMO_MACHOS[3].porToma);
    assert.equal(b.count, 1);
    assert.equal(b.litersPerToma, CONSUMO_MACHOS[3].porToma);
    assert.equal(order.perToma, CONSUMO_MACHOS[3].porToma * 2);
  });

  it("delays lower the average week of a pen", () => {
    const m1 = calf({ sexo: "M", etapaActual: "CORRAL" }, 4);
    const m2 = calf({ sexo: "M", etapaActual: "CORRAL" }, 4);
    const order = computeMilkOrder({
      calves: [m1, m2],
      pens: [pen("p1", "Corral A", [m1.id, m2.id])],
      delays: { [m1.id]: 3, [m2.id]: 3 },
    });
    assert.equal(order.machos[0].week, 4);
    assert.equal(order.machos[0].adjustedWeek, 1);
    assert.equal(order.machos[0].litersPerToma, CONSUMO_MACHOS[1].porToma);
  });

  it("groups males without a pen by 12 at their average week, as 'Sin corral'", () => {
    const calves = Array.from({ length: 13 }, () => calf({ sexo: "M", etapaActual: "CORRAL" }, 3));
    const order = computeMilkOrder({ calves, pens: [], delays: {} });
    assert.equal(order.machos.length, 1);
    const row = order.machos[0];
    assert.equal(row.name, "Sin corral");
    assert.equal(row.penId, null);
    assert.equal(row.count, 13);
    assert.equal(row.groups, 2);
    assert.equal(row.litersPerToma, 2 * CONSUMO_MACHOS[3].porToma);
  });

  it("keeps penned and unpenned males apart", () => {
    const inPen = calf({ sexo: "M", etapaActual: "CORRAL" }, 2);
    const loose = calf({ sexo: "M", etapaActual: "CORRAL" }, 5);
    const order = computeMilkOrder({ calves: [inPen, loose], pens: [pen("p1", "Corral A", [inPen.id])], delays: {} });
    assert.equal(order.machos.length, 2);
    assert.equal(order.machos.find((r) => r.penId === "p1")!.litersPerToma, CONSUMO_MACHOS[2].porToma);
    assert.equal(order.machos.find((r) => r.penId === null)!.litersPerToma, CONSUMO_MACHOS[5].porToma);
  });

  it("excludes weaned calves", () => {
    const order = computeMilkOrder({
      calves: [
        calf({ sexo: "H", etapaActual: "DESLECHADA" }, 8),
        calf({ sexo: "M", etapaActual: "DESLECHADO" }, 8),
      ],
      pens: [],
      delays: {},
    });
    assert.equal(order.perToma, 0);
    assert.deepEqual(order.hembras, []);
    assert.deepEqual(order.machos, []);
  });

  it("splits hembras, machos and total per toma including the recibidor", () => {
    const order = computeMilkOrder({
      calves: [
        calf({ sexo: "H", etapaActual: "JAULAS" }, 3),
        calf({ sexo: "H", etapaActual: "RECIBIDOR" }),
        calf({ sexo: "M", etapaActual: "RECIBIDOR" }),
        calf({ sexo: "M", etapaActual: "CORRAL" }, 3),
      ],
      pens: [],
      delays: {},
    });
    assert.equal(order.hembrasPerToma, CONSUMO_HEMBRAS[3].porToma + 2);
    assert.equal(order.machosPerToma, CONSUMO_MACHOS[3].porToma + 2);
    assert.equal(order.perToma, order.hembrasPerToma + order.machosPerToma);
  });

  it("labels each hembra with her caravana", () => {
    const h = calf({ sexo: "H", etapaActual: "JAULAS", caravana: "00001234" });
    const order = computeMilkOrder({ calves: [h], pens: [], delays: {} });
    assert.equal(order.hembras[0].label, "1234");
  });
});
