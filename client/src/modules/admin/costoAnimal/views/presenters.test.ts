import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AnimalRecord } from "../data/costRecords.ts";
import type { AnimalCost, StageCost } from "../domain/animalCost.ts";
import { animalRows, describeNotes, formatAmount } from "./presenters.ts";

const stage = (stage: StageCost["stage"], total: number | null): StageCost =>
  ({ stage, start: 0, end: 1, endedBy: "next", days: 1, milk: 0, health: 0, diet: 0, total }) as StageCost;

const record = (id: string, sex: "H" | "M", caravana: string | null): AnimalRecord => ({
  id, caravana, senasaId: `AR${id}`, status: "EN_RECRIA",
  input: { sex, dates: { birth: "", admittedAt: null, recriaAdmittedAt: null, recriaExitedAt: null, deathAt: null }, doses: [], feeding: { moves: [], changesByPen: {} } },
});

const cost = (patch: Partial<AnimalCost>): AnimalCost => ({
  stages: [stage("PREPARTO", 100), stage("GUACHERA", 2000)],
  total: 2100,
  adjusted: { value: 2200, missingMonths: [] },
  notes: { estimatedDoses: 0, cpiApproximated: false, incomplete: [] },
  ...patch,
});

describe("filas de la pestaña Por animal (026, AC-01)", () => {
  it("muestra cada etapa y deja en blanco las que no recorrió", () => {
    const [row] = animalRows([record("1", "H", "00012345")], new Map([["1", cost({})]]), "TODOS");
    assert.equal(row.label, "12345");
    assert.deepEqual([row.preparto, row.guachera, row.recria], [100, 2000, undefined]);
    assert.equal(row.total, 2100);
  });

  it("filtra por sexo y pone primero los más caros", () => {
    const records = [record("1", "H", "1"), record("2", "M", "2"), record("3", "H", "3")];
    const costs = new Map([["1", cost({ total: 10 })], ["2", cost({})], ["3", cost({ total: 30 })]]);
    assert.deepEqual(animalRows(records, costs, "H").map((r) => r.id), ["3", "1"]);
  });

  it("un animal sin fechas coherentes queda marcado, no en $0 (D-07)", () => {
    const [row] = animalRows([record("1", "H", null)], new Map([["1", null]]), "TODOS");
    assert.equal(row.total, null);
    assert.deepEqual(row.notes, ["Fechas incompletas o fuera de orden"]);
  });
});

describe("textos", () => {
  it("un importe faltante dice incompleto", () => {
    assert.equal(formatAmount(null), "Incompleto");
    assert.equal(formatAmount(undefined), "—");
    assert.equal(formatAmount(1234.5), "$ 1.234,50");
  });

  it("explica las marcas del cálculo", () => {
    assert.deepEqual(
      describeNotes(cost({ adjusted: { value: 1, missingMonths: ["2026-12"] }, notes: { estimatedDoses: 2, cpiApproximated: true, incomplete: ["milk-price", "diet-unknown"] } })),
      ["Falta el precio de la leche", "Días de Recría sin corral o sin dieta", "2 dosis con precio estimado", "Precios llevados por IPC", "Sin IPC: dic 2026"],
    );
  });
});
