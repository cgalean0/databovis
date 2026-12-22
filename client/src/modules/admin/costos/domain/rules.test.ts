import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adjustByCpi,
  changeDietPrice,
  changeDrugPrice,
  changeMilkPrice,
  CostSettingsError,
  emptyCostSettings,
  genericDietId,
  priceAt,
  resolvePrice,
  scaleAmount,
  setCpi,
  setDietBasis,
  setDrugAliases,
  toTodayPesos,
  type CommandContext,
} from "./rules.ts";
import type { Actor, CostSettings, DrugEntry } from "./types.ts";

const ADMIN: Actor = { id: "admin@campo.com", name: "Ana Admin", role: "ADMIN" };
const VET: Actor = { id: "vet@campo.com", name: "Dr. Vet", role: "VETERINARIO" };

function ctx(today = "2026-12-21"): CommandContext {
  let seq = 0;
  return { now: `${today}T12:00:00.000Z`, today, newId: () => `id-${++seq}` };
}

const FLORFENICOL: DrugEntry = {
  id: "florfenicol",
  name: "Florfenicol 30 %",
  aliases: ["florfenicol"],
  prices: [],
};

function withDrugs(...drugs: DrugEntry[]): CostSettings {
  return { ...emptyCostSettings(), drugs };
}

describe("cambios de precio (R-01, R-02, D-07)", () => {
  it("guarda el precio de la leche con su vigencia y deja el cambio en el historial", () => {
    const { state, value } = changeMilkPrice(
      emptyCostSettings(),
      { value: 600, validFrom: "2026-12-01", reason: "Precio SIGLeA de diciembre" },
      ADMIN,
      ctx(),
    );
    assert.deepEqual(state.milk, [{ validFrom: "2026-12-01", value: 600 }]);
    assert.equal(value.reason, "Precio SIGLeA de diciembre");
    assert.equal(value.from, null);
    assert.equal(value.to, 600);
    assert.deepEqual(value.actor, { id: ADMIN.id, name: ADMIN.name });
    assert.equal(state.changes.length, 1);
  });

  it("rechaza un cambio sin motivo", () => {
    assert.throws(
      () => changeMilkPrice(emptyCostSettings(), { value: 600, validFrom: "2026-12-01", reason: "  " }, ADMIN, ctx()),
      (e: unknown) => e instanceof CostSettingsError && e.field === "reason",
    );
  });

  it("rechaza precios negativos o con más de dos decimales", () => {
    for (const value of [-1, 10.123, Number.NaN]) {
      assert.throws(
        () => changeMilkPrice(emptyCostSettings(), { value, validFrom: "2026-12-01", reason: "Prueba de valor" }, ADMIN, ctx()),
        (e: unknown) => e instanceof CostSettingsError && e.field === "value",
      );
    }
  });

  it("rechaza una vigencia posterior a hoy", () => {
    assert.throws(
      () => changeMilkPrice(emptyCostSettings(), { value: 600, validFrom: "2026-12-22", reason: "Precio futuro" }, ADMIN, ctx()),
      (e: unknown) => e instanceof CostSettingsError && e.field === "validFrom",
    );
  });

  it("solo el administrador cambia precios (D-01)", () => {
    assert.throws(
      () => changeMilkPrice(emptyCostSettings(), { value: 600, validFrom: "2026-12-01", reason: "Prueba de rol" }, VET, ctx()),
      CostSettingsError,
    );
  });

  it("una vigencia en la misma fecha reemplaza el valor y el historial conserva ambos cambios (R-03)", () => {
    let state = changeMilkPrice(emptyCostSettings(), { value: 600, validFrom: "2026-12-01", reason: "Primer valor" }, ADMIN, ctx()).state;
    state = changeMilkPrice(state, { value: 620, validFrom: "2026-12-01", reason: "Corrección del valor" }, ADMIN, ctx()).state;
    assert.deepEqual(state.milk, [{ validFrom: "2026-12-01", value: 620 }]);
    assert.equal(state.changes.length, 2);
    assert.equal(state.changes[1].from, 600);
  });
});

describe("precio vigente en una fecha (R-04, AC-05)", () => {
  const entries = [
    { validFrom: "2026-11-01", value: 500 },
    { validFrom: "2026-12-10", value: 600 },
  ];

  it("usa la vigencia más reciente que empieza ese día o antes", () => {
    assert.equal(priceAt(entries, "2026-12-09")?.value, 500);
    assert.equal(priceAt(entries, "2026-12-10")?.value, 600);
  });

  it("antes de la primera vigencia no hay valor", () => {
    assert.equal(priceAt(entries, "2026-10-31"), null);
  });
});

describe("medicamentos y dietas", () => {
  it("guarda la presentación del medicamento con su fuente (R-05)", () => {
    const source = { label: "La San Martín", consultedOn: "2026-12-21" };
    const { state } = changeDrugPrice(
      withDrugs(FLORFENICOL),
      {
        drugId: "florfenicol",
        presentation: { amount: 100, unit: "ml", price: 22706 },
        validFrom: "2026-12-21",
        reason: "Precio de referencia",
        source,
      },
      ADMIN,
      ctx(),
    );
    assert.deepEqual(state.drugs[0].prices, [
      { validFrom: "2026-12-21", value: { amount: 100, unit: "ml", price: 22706 }, source },
    ]);
  });

  it("rechaza una presentación sin cantidad", () => {
    assert.throws(
      () =>
        changeDrugPrice(
          withDrugs(FLORFENICOL),
          { drugId: "florfenicol", presentation: { amount: 0, unit: "ml", price: 100 }, validFrom: "2026-12-21", reason: "Sin cantidad" },
          ADMIN,
          ctx(),
        ),
      (e: unknown) => e instanceof CostSettingsError && e.field === "amount",
    );
  });

  it("un alias pertenece a un solo medicamento (R-06)", () => {
    const meloxicam: DrugEntry = { id: "meloxicam", name: "Meloxicam 2 %", aliases: ["metacam"], prices: [] };
    assert.throws(
      () => setDrugAliases(withDrugs(FLORFENICOL, meloxicam), { drugId: "florfenicol", aliases: ["Metacam"], reason: "Alias repetido" }, ADMIN, ctx()),
      (e: unknown) => e instanceof CostSettingsError && e.field === "aliases",
    );
  });

  it("el precio de una dieta nueva crea su entrada con el nombre", () => {
    const { state } = changeDietPrice(
      emptyCostSettings(),
      { dietId: "d-1", dietName: "Recría 1", value: 350, validFrom: "2026-12-21", reason: "Precio de la ración" },
      ADMIN,
      ctx(),
    );
    assert.deepEqual(state.diets, [{ dietId: "d-1", name: "Recría 1", prices: [{ validFrom: "2026-12-21", value: 350 }] }]);
  });
});

describe("base de los kg de las dietas (D-13, AC-14)", () => {
  it("por defecto es tal cual y cada base tiene su genérico", () => {
    assert.equal(emptyCostSettings().dietBasis, "TAL_CUAL");
    assert.equal(genericDietId("TAL_CUAL"), "GENERICA_TAL_CUAL");
    assert.equal(genericDietId("MS"), "GENERICA");
  });

  it("cambiar la base exige motivo y queda en el historial, sin tocar los precios", () => {
    assert.throws(
      () => setDietBasis(emptyCostSettings(), { basis: "MS", reason: "" }, ADMIN, ctx()),
      (e: unknown) => e instanceof CostSettingsError && e.field === "reason",
    );
    const { state, value } = setDietBasis(emptyCostSettings(), { basis: "MS", reason: "El vet carga kg de MS" }, ADMIN, ctx());
    assert.equal(state.dietBasis, "MS");
    assert.deepEqual([value.target, value.from, value.to, value.validFrom], [{ kind: "dietBasis" }, "TAL_CUAL", "MS", "2026-12-21"]);
    assert.deepEqual(state.diets, []);
  });

  it("rechaza elegir la base que ya está, una base desconocida o un rol que no es admin", () => {
    const reason = "Motivo del cambio";
    assert.throws(() => setDietBasis(emptyCostSettings(), { basis: "TAL_CUAL", reason }, ADMIN, ctx()), CostSettingsError);
    assert.throws(() => setDietBasis(emptyCostSettings(), { basis: "SECO" as never, reason }, ADMIN, ctx()), CostSettingsError);
    assert.throws(() => setDietBasis(emptyCostSettings(), { basis: "MS", reason }, VET, ctx()), CostSettingsError);
  });
});

describe("inflación (D-06, D-10, R-08, AC-09)", () => {
  const cpi = [
    { month: "2026-05", value: 11607.3937 },
    { month: "2026-10", value: 12785.9321 },
  ];

  it("lleva un importe a pesos del último mes cargado", () => {
    const result = toTodayPesos(1000, "2026-05", cpi);
    assert.equal(result.adjusted, true);
    assert.equal(Math.round(result.value * 100) / 100, 1101.53);
    assert.equal(result.toMonth, "2026-10");
  });

  it("un mes sin IPC no se ajusta y lo avisa", () => {
    const result = toTodayPesos(1000, "2026-06", cpi);
    assert.deepEqual(result, { value: 1000, adjusted: false, toMonth: "2026-10", missingMonth: "2026-06" });
  });

  it("actualiza un precio viejo entre dos meses (toltrazuril del plan)", () => {
    assert.equal(Math.round(adjustByCpi(16400, "2026-05", "2026-10", cpi)! * 100) / 100, 18065.15);
    assert.equal(adjustByCpi(16400, "2026-04", "2026-10", cpi), null);
  });

  it("carga un mes de IPC y rechaza valores no positivos o meses futuros", () => {
    const { state } = setCpi(emptyCostSettings(), { month: "2026-11", value: 12977.72, reason: "Dato del INDEC" }, ADMIN, ctx());
    assert.deepEqual(state.cpi, [{ month: "2026-11", value: 12977.72 }]);
    assert.throws(() => setCpi(state, { month: "2026-11", value: 0, reason: "Valor cero" }, ADMIN, ctx()), CostSettingsError);
    assert.throws(() => setCpi(state, { month: "2027-01", value: 1, reason: "Mes futuro" }, ADMIN, ctx()), CostSettingsError);
  });

  it("el dato oficial reemplaza al estimado (M-02)", () => {
    const estimated = { ...emptyCostSettings(), cpi: [{ month: "2026-11", value: 12996.9, estimated: true }] };
    const { state } = setCpi(estimated, { month: "2026-11", value: 12977.72, reason: "Dato del INDEC" }, ADMIN, ctx());
    assert.deepEqual(state.cpi, [{ month: "2026-11", value: 12977.72 }]);
  });
});

describe("precios hacia atrás con IPC (D-12, AC-13)", () => {
  const cpi = [
    { month: "2026-05", value: 11607.3937 },
    { month: "2026-10", value: 12785.9321 },
  ];
  const diet = [{ validFrom: "2026-12-21", value: 357.87 }];

  it("dentro de la vigencia usa el precio tal cual", () => {
    assert.deepEqual(resolvePrice(diet, "2026-12-22", cpi, scaleAmount), { value: 357.87, cpiApproximated: false });
  });

  it("antes de la primera vigencia lleva el precio a pesos de ese mes", () => {
    const result = resolvePrice(diet, "2026-05-10", cpi, scaleAmount);
    assert.equal(result?.cpiApproximated, true);
    // 357,87 × 11.607,39 / 12.785,93 (diciembre todavía no tiene IPC: usa octubre)
    assert.equal(Math.round(result!.value * 100) / 100, 324.88);
  });

  it("un mes posterior al último IPC usa el último índice", () => {
    const result = resolvePrice(diet, "2026-11-15", cpi, scaleAmount);
    assert.deepEqual(result, { value: 357.87, cpiApproximated: true });
  });

  it("si falta el IPC de un mes dentro de la serie queda sin valor", () => {
    assert.equal(resolvePrice(diet, "2026-07-01", cpi, scaleAmount), null);
  });

  it("sin precios cargados no hay valor", () => {
    assert.equal(resolvePrice([], "2026-12-22", cpi, scaleAmount), null);
  });
});
