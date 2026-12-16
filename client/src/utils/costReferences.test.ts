import assert from "node:assert/strict";
import { it } from "node:test";
import { referencias, subtotalDiarioGuachera } from "../data/costReferences.ts";
import { calcularCostos, type RegistroCosto } from "./productionCosts.ts";

it("convierte bolsa y materia seca a costo diario sin redondear los insumos", () => {
  assert.equal(referencias.iniciador.precioBolsa / referencias.iniciador.kgBolsa, 676);
  assert.equal(subtotalDiarioGuachera.toFixed(2), "3555.31");
});

it("combina las referencias con las fechas del ternero y separa gasto de pérdida", () => {
  const ternero: RegistroCosto = {
    status: "MUERTO",
    birthDateTime: "2026-11-29T00:00:00-03:00",
    admittedAt: "2026-11-30T00:00:00-03:00",
    deathAt: "2026-12-03T00:00:00-03:00",
  };
  const diciembre = {
    desde: new Date("2026-12-01T00:00:00-03:00"),
    hasta: new Date("2027-01-01T00:00:00-03:00"),
  };

  // Solo para esta prueba: 100, 20 y 30 son importes sintéticos, no precios.
  const resultado = calcularCostos([ternero], diciembre, {
    preparto: { alimentacion: 100, sanidad: 20 },
    guachera: { alimentacion: subtotalDiarioGuachera, sanidad: 30 },
  });
  assert.ok(resultado);
  assert.equal(resultado.total.toFixed(2), "7170.61");
  assert.equal(resultado.perdidaAcumulada.toFixed(2), "10875.92");
  assert.equal(resultado.muertes, 1);
  assert.equal(resultado.costoPorEgreso, null);
});
