import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findDrug } from "../domain/drugPricing.ts";
import { normalizeName, priceAt } from "../domain/rules.ts";
import { GENERIC_DIET_AS_FED_ID, GENERIC_DIET_ID } from "../domain/types.ts";
import { seedCostSettings } from "./seed.ts";

describe("valores precargados (AC-02)", () => {
  const seed = seedCostSettings();

  it("trae leche, dieta genérica e IPC con fuente", () => {
    assert.equal(priceAt(seed.milk, "2026-12-21")?.value, 559.41);
    const diet = seed.diets.find((d) => d.dietId === GENERIC_DIET_ID);
    // M-02: 50 % corn silage, 35 % ground corn and 15 % soybean expeller (dry matter), INTA Rafaela March 2026 prices.
    assert.equal(diet?.prices[0].value, 334.55);
    assert.match(diet?.prices[0].source?.label ?? "", /INTA Rafaela/);
    const asFed = seed.diets.find((d) => d.dietId === GENERIC_DIET_AS_FED_ID);
    assert.equal(asFed?.prices[0].value, 167.28);
    assert.equal(seed.dietBasis, "TAL_CUAL");
  });

  it("estima noviembre y diciembre con el punto medio del rango (M-02)", () => {
    assert.equal(seed.cpi.length, 36);
    assert.deepEqual(seed.cpi.slice(-3), [
      { month: "2026-10", value: 12785.9321 },
      { month: "2026-11", value: 12996.9, estimated: true },
      { month: "2026-12", value: 13224.3458, estimated: true },
    ]);
  });

  it("todo medicamento tiene precio: los que no se publican, estimados por compuesto (M-02)", () => {
    assert.ok(seed.drugs.every((d) => d.prices.length > 0));
    const perUnit = (id: string) => {
      const { amount, price, unit } = seed.drugs.find((d) => d.id === id)!.prices[0].value;
      return [Math.round((price / amount) * 100) / 100, unit];
    };
    assert.deepEqual(perUnit("meloxicam"), [349.19, "ml"]);
    assert.deepEqual(perUnit("antibiotico"), [273.68, "ml"]);
    assert.deepEqual(perUnit("niketamida"), [935.35, "ml"]);
    assert.deepEqual(perUnit("rehidratacion"), [6984.96, "dosis"]);
  });

  it("actualiza por IPC el toltrazuril como dice el plan", () => {
    const toltrazuril = seed.drugs.find((d) => d.id === "toltrazuril");
    assert.equal(toltrazuril?.prices[0].value.price, 18684.58);
  });

  it("reconoce los medicamentos del alta en Preparto (enum Drug del servidor)", () => {
    for (const code of ["NIKETAMIDA", "DEXA", "METACAM", "BISOLVON", "ATB"]) {
      assert.ok(findDrug(seed.drugs, code), code);
    }
  });

  it("no repite un nombre o alias entre medicamentos (R-06)", () => {
    const names = seed.drugs.flatMap((d) => [d.name, ...d.aliases].map(normalizeName));
    assert.equal(new Set(names).size, names.length);
  });

  it("cada valor precargado es la primera entrada del historial (D-07)", () => {
    const priced = seed.drugs.filter((d) => d.prices.length > 0).length;
    // IPC series + milk + priced drugs + generic diet in dry matter and as fed
    assert.equal(seed.changes.length, 1 + 1 + priced + 2);
    assert.ok(seed.changes.every((c) => c.reason.length >= 5 && c.actor.id === "sistema"));
  });
});
