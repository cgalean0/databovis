import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CalfResponse, CalfSummary } from "../../../../api/calves.ts";
import type { TreatmentJson } from "../../../../api/treatments.ts";
import { loadCostRecords, toCostInput, type CostSources } from "./costRecords.ts";

const calf = (patch: Partial<CalfResponse> = {}) => ({
  id: "c1", senasaId: "AR1", caravana: "0011", sex: "H", status: "EN_RECRIA", weightKg: 38,
  birthDateTime: "2026-09-28T08:00:00", admittedAt: "2026-09-29T00:00:00", admissionWeightKg: 40,
  deathAt: null, exitedAt: "2026-11-24T00:00:00",
  birthTreatments: [{ drug: "DEXA", dose: "1 ml", time: "08:30:00" }],
  events: [
    { type: "ADMITTED", at: "2026-09-29T00:00:00", performedBy: "vet", detail: null },
    { type: "RECRIA_ADMITTED", at: "2026-11-24T00:00:00", performedBy: "vet", detail: "Ingreso a Recría" },
  ],
  ...patch,
}) as unknown as CalfResponse;

const treatment = {
  id: "t1", calfId: "c1",
  drugs: [{
    id: "d1", drug: "Florfenicol", dose: "2 ml / 15 kg", route: "IM", frequency: "48 h", durationDays: 3,
    doses: [
      { id: "x1", number: 1, dueAt: "2026-10-20T10:00:00", givenAt: "2026-10-20T10:05:00", givenBy: "vet" },
      { id: "x2", number: 2, dueAt: "2026-10-22T10:00:00", givenAt: null, givenBy: null },
    ],
  }],
} as unknown as TreatmentJson;

describe("datos de costo de un animal (026, T11)", () => {
  it("arma etapas, dosis dadas, pesos y dieta de Recría desde la API", () => {
    const input = toCostInput(calf(), {
      treatments: [treatment],
      moves: [{ id: "m1", calfId: "c1", fromPenNumber: null, toPenNumber: 3, movedBy: "x", movedAt: "2026-11-24T00:00:00" }],
      weighings: [{ id: "w1", calfId: "c1", weighedOn: "2026-12-10", weightKg: 90, dailyGainKg: null, recordedBy: "x", recordedAt: "x" }],
      changesByPen: { 3: [{ at: "2026-11-01T00:00:00", dietId: "dieta-1", kg: 5 }] },
    });
    assert.deepEqual(input.dates, {
      birth: "2026-09-28T08:00:00", admittedAt: "2026-09-29T00:00:00",
      recriaAdmittedAt: "2026-11-24T00:00:00", recriaExitedAt: null, deathAt: null,
    });
    // Only given doses count (025, D-03); the weight is the last one known before each dose.
    assert.deepEqual(input.doses, [
      { at: "2026-09-28T08:30:00", drug: "DEXA", dose: "1 ml", weightKg: null },
      { at: "2026-10-20T10:05:00", drug: "Florfenicol", dose: "2 ml / 15 kg", weightKg: 40 },
    ]);
    assert.deepEqual(input.feeding.moves, [{ at: "2026-11-24T00:00:00", penNumber: 3 }]);
    assert.equal(input.sex, "H");
  });

  it("toma el egreso de Recría de su evento", () => {
    const exited = calf({ status: "EGRESADO_RECRIA", events: [
      { type: "RECRIA_ADMITTED", at: "2026-11-24T00:00:00", performedBy: "v", detail: null },
      { type: "RECRIA_EXITED", at: "2026-12-15T09:00:00", performedBy: "v", detail: "Egreso de Recría: Feedlot" },
    ] } as Partial<CalfResponse>);
    const input = toCostInput(exited, { treatments: [], moves: [], weighings: [], changesByPen: {} });
    assert.equal(input.dates.recriaExitedAt, "2026-12-15T09:00:00");
  });
});

describe("carga en lotes (026, T11)", () => {
  const summaries = [
    { id: "c1", status: "EN_RECRIA" },
    { id: "c2", status: "EN_GUACHERA" },
    { id: "c3", status: "EN_GUACHERA" },
  ] as CalfSummary[];

  function sources(calls: string[]): CostSources {
    return {
      listCalves: async () => summaries,
      getCalf: async (id) => {
        calls.push(`calf ${id}`);
        if (id === "c3") throw new Error("caída");
        return calf({ id, status: id === "c1" ? "EN_RECRIA" : "EN_GUACHERA", events: id === "c1" ? calf().events : [] } as Partial<CalfResponse>);
      },
      listTreatments: async (id) => (calls.push(`treatments ${id}`), []),
      listPenMoves: async (id) => (calls.push(`moves ${id}`), []),
      listWeighings: async (id) => (calls.push(`weighings ${id}`), []),
      listPens: async () => [{ id: "p3", number: 3 }] as never,
      listDietChanges: async (penId) => (calls.push(`diet ${penId}`), [
        { id: "x", penId, fromDietName: null, fromKg: null, toDietName: "Recría 1", toKg: 5, reason: null, changedBy: "x", changedAt: "2026-11-01T00:00:00" },
      ]),
      listDiets: async () => [{ id: "dieta-1", name: "RECRÍA 1", kgPerAnimalPerDay: 5 }],
    };
  }

  it("lee Recría solo de los que llegaron y cuenta los que fallan sin cortar la carga", async () => {
    const calls: string[] = [];
    const { records, failed } = await loadCostRecords(sources(calls));
    assert.deepEqual(records.map((r) => r.id), ["c1", "c2"]);
    assert.equal(failed, 1);
    assert.ok(!calls.includes("moves c2"));
    assert.equal(calls.filter((c) => c.startsWith("diet")).length, 1);
    // Diet names are matched to the price list id ignoring case and accents.
    assert.deepEqual(records[0].input.feeding.changesByPen, { 3: [{ at: "2026-11-01T00:00:00", dietId: "dieta-1", kg: 5 }] });
    // D-12: the Guachera exit, for the cost per calf that left Guachera.
    assert.equal(records[0].guacheraExitedAt, "2026-11-24T00:00:00");
  });
});
