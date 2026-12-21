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
    assert.equal(diet?.prices[0].value, 357.87);
    assert.deepEqual(diet?.prices[0].source?.cpiAdjusted, { originalPrice: 170, originalMonth: "2024-05", toMonth: "2026-10" });
    const asFed = seed.diets.find((d) => d.dietId === GENERIC_DIET_AS_FED_ID);
    assert.equal(asFed?.prices[0].value, 178.94);
    assert.equal(seed.dietBasis, "TAL_CUAL");
    assert.equal(seed.cpi.length, 34);
    assert.equal(seed.cpi.at(-1)?.month, "2026-10");
  });

  it("actualiza por IPC el toltrazuril como dice el plan", () => {
    const toltrazuril = seed.drugs.find((d) => d.id === "toltrazuril");
    assert.equal(toltrazuril?.prices[0].value.price, 18065.15);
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
