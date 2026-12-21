import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { doseCost, findDrug, parseDose, referenceWeightKg, valueDoses } from "./drugPricing.ts";
import type { DrugEntry } from "./types.ts";

const DRUGS: DrugEntry[] = [
  {
    id: "florfenicol",
    name: "Florfenicol 30 %",
    aliases: ["florfenicol"],
    prices: [{ validFrom: "2026-12-01", value: { amount: 100, unit: "ml", price: 1000 } }],
  },
  {
    id: "meloxicam",
    name: "Meloxicam 2 %",
    aliases: ["Metacam"],
    prices: [{ validFrom: "2026-12-01", value: { amount: 50, unit: "ml", price: 1500 } }],
  },
  {
    id: "vacuna",
    name: "Vacuna clostridial",
    aliases: [],
    prices: [{ validFrom: "2026-12-01", value: { amount: 50, unit: "dosis", price: 25000 } }],
  },
  { id: "niketamida", name: "Niketamida", aliases: ["NIKETAMIDA"], prices: [] },
];

describe("asociar el texto del tratamiento a un medicamento (D-03, AC-08)", () => {
  it("reconoce nombre y alias sin distinguir mayúsculas, acentos ni signos", () => {
    assert.equal(findDrug(DRUGS, "FLORFENICOL 30%")?.id, "florfenicol");
    assert.equal(findDrug(DRUGS, "metacam")?.id, "meloxicam");
    assert.equal(findDrug(DRUGS, "Meloxicam 2%")?.id, "meloxicam");
    assert.equal(findDrug(DRUGS, "Ivermectina"), null);
  });
});

describe("leer la dosis", () => {
  it("lee dosis fijas y por peso, con coma o punto", () => {
    assert.deepEqual(parseDose("3 ml"), { amount: 3, unit: "ml", perKg: null });
    assert.deepEqual(parseDose("2 ml / 15 kg"), { amount: 2, unit: "ml", perKg: 15 });
    assert.deepEqual(parseDose("2,5cc/100kg"), { amount: 2.5, unit: "ml", perKg: 100 });
    assert.deepEqual(parseDose("1 dosis"), { amount: 1, unit: "dosis", perKg: null });
  });

  it("no inventa una dosis que no puede leer", () => {
    assert.equal(parseDose("según peso"), null);
    assert.equal(parseDose(""), null);
  });
});

describe("peso de referencia (D-11)", () => {
  it("va de 38,4 kg al nacer a 107 kg a los 80 días", () => {
    assert.equal(referenceWeightKg(0).kg, 38.4);
    assert.equal(referenceWeightKg(40).kg, 72.7);
    assert.deepEqual(referenceWeightKg(80), { kg: 107, estimated: false });
    assert.deepEqual(referenceWeightKg(120), { kg: 107, estimated: true });
  });
});

describe("costo de una dosis aplicada (D-03, AC-06)", () => {
  const on = "2026-12-15";

  it("dosis por peso: 2 ml / 15 kg en 45 kg a $10/ml cuesta $60", () => {
    const result = doseCost(DRUGS, { drug: "Florfenicol 30%", dose: "2 ml / 15 kg", givenOn: on, weightKg: 45, ageDays: 10 });
    assert.deepEqual(result, { kind: "priced", amount: 60, estimated: false, cpiApproximated: false });
  });

  it("dosis fija: 3 ml a $30/ml cuesta $90", () => {
    const result = doseCost(DRUGS, { drug: "Metacam", dose: "3 ml", givenOn: on, weightKg: null, ageDays: 10 });
    assert.deepEqual(result, { kind: "priced", amount: 90, estimated: false, cpiApproximated: false });
  });

  it("presentación por dosis: una dosis de vacuna cuesta precio / dosis del frasco", () => {
    const result = doseCost(DRUGS, { drug: "Vacuna clostridial", dose: "1 dosis", givenOn: on, weightKg: null, ageDays: 10 });
    assert.deepEqual(result, { kind: "priced", amount: 500, estimated: false, cpiApproximated: false });
  });

  it("sin peso usa el de referencia, y pasados los 80 días lo marca estimado", () => {
    const young = doseCost(DRUGS, { drug: "florfenicol", dose: "2 ml / 15 kg", givenOn: on, weightKg: null, ageDays: 0 });
    assert.deepEqual(young, { kind: "priced", amount: 51.2, estimated: false, cpiApproximated: false });
    const old = doseCost(DRUGS, { drug: "florfenicol", dose: "2 ml / 15 kg", givenOn: on, weightKg: null, ageDays: 100 });
    assert.equal(old.kind === "priced" && old.estimated, true);
  });

  it("explica por qué no puede valorar una dosis", () => {
    const base = { givenOn: on, weightKg: 40, ageDays: 5 };
    assert.deepEqual(doseCost(DRUGS, { ...base, drug: "Ivermectina", dose: "1 ml" }), { kind: "unpriced", reason: "unknown-drug" });
    assert.deepEqual(doseCost(DRUGS, { ...base, drug: "Niketamida", dose: "1 ml" }), { kind: "unpriced", reason: "no-price" });
    assert.deepEqual(doseCost(DRUGS, { ...base, drug: "florfenicol", dose: "a criterio" }), { kind: "unpriced", reason: "unreadable-dose" });
    assert.deepEqual(doseCost(DRUGS, { ...base, drug: "Vacuna clostridial", dose: "5 ml" }), { kind: "unpriced", reason: "unit-mismatch" });
    assert.deepEqual(doseCost(DRUGS, { ...base, drug: "florfenicol", dose: "1 ml", givenOn: "2026-11-30" }), { kind: "unpriced", reason: "no-price" }); // sin IPC no hay D-12
  });
});

describe("valorar las dosis de un animal (D-03, AC-07)", () => {
  const on = "2026-12-15";

  it("las dosis sin precio usan el promedio de las valoradas y quedan estimadas", () => {
    const result = valueDoses(DRUGS, [
      { drug: "florfenicol", dose: "3 ml", givenOn: on, weightKg: 40, ageDays: 5 }, // $30
      { drug: "Metacam", dose: "3 ml", givenOn: on, weightKg: 40, ageDays: 5 }, // $90
      { drug: "Niketamida", dose: "2 ml", givenOn: on, weightKg: 40, ageDays: 5 }, // promedio $60
    ]);
    assert.deepEqual(
      { total: result.total, priced: result.priced, estimated: result.estimated },
      { total: 180, priced: 2, estimated: 1 },
    );
    assert.deepEqual(result.items[2], { kind: "estimated", amount: 60, reason: "no-price" });
  });

  it("si ninguna dosis tiene precio, el total queda incompleto y no es $0", () => {
    const result = valueDoses(DRUGS, [{ drug: "Niketamida", dose: "2 ml", givenOn: on, weightKg: 40, ageDays: 5 }]);
    assert.equal(result.total, null);
  });

  it("sin dosis aplicadas el costo es cero", () => {
    assert.equal(valueDoses(DRUGS, []).total, 0);
  });
});

describe("dosis anteriores a la primera vigencia (D-12)", () => {
  it("valora con el precio llevado hacia atrás por IPC y lo marca", () => {
    const cpi = [
      { month: "2026-05", value: 50 },
      { month: "2026-12", value: 100 },
    ];
    const result = doseCost(DRUGS, { drug: "florfenicol", dose: "3 ml", givenOn: "2026-05-20", weightKg: 40, ageDays: 5 }, cpi);
    // $10/ml en diciembre → $5/ml en mayo
    assert.deepEqual(result, { kind: "priced", amount: 15, estimated: false, cpiApproximated: true });
  });
});
