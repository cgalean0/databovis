import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyCostSettings } from "../domain/rules.ts";
import type { CostChange, CostSettings } from "../domain/types.ts";
import { cpiRows, describeTarget, dietRows, drugRows, formatChangeValue, formatMoney, historyRows, milkRows, parseAmount } from "./presenters.ts";

const SETTINGS: CostSettings = {
  ...emptyCostSettings(),
  milk: [
    { validFrom: "2026-11-01", value: 559.41 },
    { validFrom: "2026-12-20", value: 600 },
  ],
  drugs: [
    { id: "niketamida", name: "Niketamida", aliases: [], prices: [] },
    {
      id: "florfenicol",
      name: "Florfenicol 30 %",
      aliases: ["Nuflor"],
      prices: [{ validFrom: "2026-12-21", value: { amount: 100, unit: "ml", price: 22706 } }],
    },
  ],
};

function change(id: string, at: string, target: CostChange["target"]): CostChange {
  return { id, target, from: null, to: 1, validFrom: "2026-12-21", reason: "Motivo", actor: { id: "a", name: "Ana" }, at };
}

describe("formato de importes", () => {
  it("usa pesos con dos decimales y separador de miles", () => {
    assert.equal(formatMoney(559.41), "$ 559,41");
    assert.equal(formatMoney(22706), "$ 22.706,00");
  });

  it("muestra cada tipo de valor del historial (AC-04)", () => {
    assert.equal(formatChangeValue(null), "—");
    assert.equal(formatChangeValue(600), "$ 600,00");
    assert.equal(formatChangeValue({ amount: 100, unit: "ml", price: 22706 }), "100 ml a $ 22.706,00");
    assert.equal(formatChangeValue(["Nuflor", "Florfenicol"]), "Nuflor, Florfenicol");
    assert.equal(formatChangeValue([]), "Sin alias");
  });
});

describe("filas de la pantalla", () => {
  it("leche: la vigencia más nueva primero y la de hoy marcada", () => {
    const rows = milkRows(SETTINGS, "2026-12-21");
    assert.deepEqual(rows.map((r) => [r.validFrom, r.current]), [["2026-12-20", true], ["2026-11-01", false]]);
  });

  it("medicamentos: precio vigente y por unidad; sin precio queda null y va al final", () => {
    const rows = drugRows(SETTINGS, "2026-12-21");
    assert.deepEqual(rows.map((r) => r.id), ["florfenicol", "niketamida"]);
    assert.equal(rows[0].unitPrice, 227.06);
    assert.equal(rows[0].unitLabel, "ml");
    assert.equal(rows[1].current, null);
  });

  it("historial: lo más reciente primero, con el nombre de lo que cambió", () => {
    const settings = {
      ...SETTINGS,
      changes: [
        change("1", "2026-12-21T10:00:00.000Z", { kind: "milk" }),
        change("2", "2026-12-21T11:00:00.000Z", { kind: "drugPrice", drugId: "florfenicol" }),
      ],
    };
    const rows = historyRows(settings);
    assert.deepEqual(rows.map((r) => r.id), ["2", "1"]);
    assert.equal(rows[0].what, "Precio de Florfenicol 30 %");
  });

  it("historial: entre cambios de la misma hora, la vigencia más actual arriba", () => {
    const at = "2026-12-22T12:00:00.000Z";
    const settings = {
      ...SETTINGS,
      changes: [
        { ...change("ipc", at, { kind: "cpiSeries", from: "2024-01", to: "2026-12" }), validFrom: "2024-01-01" },
        { ...change("leche", at, { kind: "milk" }), validFrom: "2026-11-01" },
        { ...change("droga", at, { kind: "drugPrice", drugId: "florfenicol" }), validFrom: "2026-12-22" },
        { ...change("nuevo", "2026-12-23T08:00:00.000Z", { kind: "milk" }), validFrom: "2026-12-01" },
      ],
    };
    assert.deepEqual(historyRows(settings).map((r) => r.id), ["nuevo", "droga", "leche", "ipc"]);
  });

  it("historial: separa el valor anterior y el nuevo, y si rige desde una fecha", () => {
    const settings = {
      ...SETTINGS,
      changes: [
        { ...change("1", "2026-12-21T10:00:00.000Z", { kind: "milk" }), from: 500, to: 559.41 },
        change("2", "2026-12-21T11:00:00.000Z", { kind: "milk" }),
        { ...change("3", "2026-12-21T12:00:00.000Z", { kind: "cpiSeries", from: "2024-01", to: "2026-12" }), to: null },
        { ...change("4", "2026-12-21T13:00:00.000Z", { kind: "dietBasis" }), from: "MS", to: "TAL_CUAL" },
      ],
    };
    const byId = new Map(historyRows(settings).map((r) => [r.id, r]));
    assert.deepEqual([byId.get("1")?.before, byId.get("1")?.after], ["$ 500,00", "$ 559,41"]);
    // A first value has nothing before; a whole series has no single value.
    assert.deepEqual([byId.get("2")?.before, byId.get("2")?.after], [null, "$ 1,00"]);
    assert.deepEqual([byId.get("3")?.before, byId.get("3")?.after], [null, null]);
    assert.deepEqual([byId.get("4")?.after, byId.get("4")?.dated], ["Tal cual", false]);
    assert.equal(byId.get("1")?.dated, true);
  });

  it("describe todos los destinos de un cambio", () => {
    assert.equal(describeTarget({ kind: "milk" }, SETTINGS), "Precio de la leche");
    assert.equal(describeTarget({ kind: "drugAliases", drugId: "florfenicol" }, SETTINGS), "Alias de Florfenicol 30 %");
    assert.equal(describeTarget({ kind: "drugPrice", drugId: "borrado" }, SETTINGS), "Precio de borrado");
    assert.equal(describeTarget({ kind: "dietPrice", dietId: "GENERICA" }, SETTINGS), "Precio de la dieta Genérica, materia seca");
    assert.equal(describeTarget({ kind: "cpi", month: "2026-10" }, SETTINGS), "IPC de 2026-10");
    assert.equal(describeTarget({ kind: "cpiSeries", from: "2024-01", to: "2026-10" }, SETTINGS), "Serie de IPC 2024-01 a 2026-10");
  });
});

describe("dietas e IPC (D-04, R-08)", () => {
  const settings: CostSettings = {
    ...SETTINGS,
    diets: [
      { dietId: "GENERICA", name: "Genérica (materia seca)", prices: [{ validFrom: "2026-12-21", value: 357.87 }] },
      { dietId: "GENERICA_TAL_CUAL", name: "Genérica (tal cual)", prices: [{ validFrom: "2026-12-21", value: 178.94 }] },
      { dietId: "d1", name: "Recría 1", prices: [{ validFrom: "2026-12-21", value: 400 }] },
    ],
    cpi: [
      { month: "2026-09", value: 12514.1508 },
      { month: "2026-10", value: 12785.9321 },
    ],
  };
  const server = [
    { id: "d1", name: "Recría 1", kgPerAnimalPerDay: 4 },
    { id: "d2", name: "Recría 2", kgPerAnimalPerDay: 5 },
  ];

  it("las dos genéricas van primero, marcada la de la base, y cada dieta usa su precio o esa genérica (D-13)", () => {
    const rows = dietRows(settings, server, "2026-12-21");
    assert.deepEqual(
      rows.map((r) => [r.dietId, r.price, r.usesGeneric, r.kgPerAnimalPerDay, r.inUse]),
      [
        ["GENERICA_TAL_CUAL", 178.94, false, null, true],
        ["GENERICA", 357.87, false, null, false],
        ["d1", 400, false, 4, true],
        ["d2", 178.94, true, 5, true],
      ],
    );
  });

  it("con base materia seca, las dietas sin precio usan la genérica de MS", () => {
    const rows = dietRows({ ...settings, dietBasis: "MS" }, server, "2026-12-21");
    assert.deepEqual(rows.map((r) => [r.dietId, r.price, r.inUse]), [
      ["GENERICA_TAL_CUAL", 178.94, false],
      ["GENERICA", 357.87, true],
      ["d1", 400, true],
      ["d2", 357.87, true],
    ]);
  });

  it("sin el servidor muestra solo las genéricas, con nombre fijo aunque lo guardado diga otro", () => {
    assert.deepEqual(dietRows(settings, null, "2026-12-21").map((r) => [r.dietId, r.name]), [
      ["GENERICA_TAL_CUAL", "Genérica, tal cual"],
      ["GENERICA", "Genérica, materia seca"],
    ]);
  });

  it("describe el cambio de base en el historial", () => {
    assert.equal(describeTarget({ kind: "dietBasis" }, settings), "Base de los kg de las dietas");
    assert.equal(describeTarget({ kind: "dietPrice", dietId: "GENERICA" }, settings), "Precio de la dieta Genérica, materia seca");
    assert.equal(formatChangeValue("MS", { kind: "dietBasis" }), "Materia seca");
    assert.equal(formatChangeValue("TAL_CUAL", { kind: "dietBasis" }), "Tal cual");
  });

  it("IPC: el mes más nuevo primero, con la variación contra el anterior", () => {
    const rows = cpiRows(settings);
    assert.deepEqual(rows.map((r) => [r.month, r.monthlyPct]), [["2026-10", 2.2], ["2026-09", null]]);
  });

  it("IPC: marca los meses estimados (M-02)", () => {
    const rows = cpiRows({ ...settings, cpi: [{ month: "2026-10", value: 100 }, { month: "2026-11", value: 101.65, estimated: true }] });
    assert.deepEqual(rows.map((r) => [r.month, r.estimated]), [["2026-11", true], ["2026-10", false]]);
  });
});

describe("lectura de importes escritos a mano", () => {
  it("entiende el formato argentino y el punto decimal", () => {
    assert.equal(parseAmount("5.000"), 5000);
    assert.equal(parseAmount("1.234,56"), 1234.56);
    assert.equal(parseAmount("22706"), 22706);
    assert.equal(parseAmount("559,41"), 559.41);
    assert.equal(parseAmount("559.41"), 559.41);
    assert.equal(parseAmount(" 12.785,9321 "), 12785.9321);
  });

  it("lo vacío o ilegible no es un número (el dominio lo rechaza)", () => {
    assert.ok(Number.isNaN(parseAmount("")));
    assert.ok(Number.isNaN(parseAmount("abc")));
  });
});

describe("el historial muestra el IPC como índice, no como dinero", () => {
  it("formatea según lo que cambió", () => {
    assert.equal(formatChangeValue(13100, { kind: "cpi", month: "2026-11" }), "13.100");
    assert.equal(formatChangeValue(600, { kind: "milk" }), "$ 600,00");
  });
});
