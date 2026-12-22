import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Ternero } from "../../../types/ternero.ts";
import { guacheraDeathsByMonth, symptomGroup, topDiseases, weaningSummary } from "./dashboard.ts";

function calf(partial: Partial<Ternero>): Ternero {
  return { id: partial.id ?? "x", fechaNacimiento: "2026-01-01T06:00:00", ...partial } as Ternero;
}

describe("guachera vet dashboard (feature 027 S2)", () => {
  it("groups the free-text reasons by symptom: diarrea and diarrea leve are one disease", () => {
    assert.equal(symptomGroup("Diarrea"), "Diarrea");
    assert.equal(symptomGroup("diarrea leve"), "Diarrea");
    assert.equal(symptomGroup("  DIARREA con sangre "), "Diarrea");
    assert.equal(symptomGroup("Neumonía / respiratoria"), "Neumonía / respiratorio");
    assert.equal(symptomGroup("tos y moco"), "Neumonía / respiratorio");
    assert.equal(symptomGroup("Onfalitis"), "Onfalitis / ombligo");
    assert.equal(symptomGroup("ombligo inflamado"), "Onfalitis / ombligo");
    assert.equal(symptomGroup("Coccidiosis"), "Coccidiosis");
  });

  it("keeps an unknown reason as its own disease, ignoring case and accents", () => {
    assert.equal(symptomGroup("Artritis"), "Artritis");
    assert.equal(symptomGroup("artrítis"), "Artritis");
    assert.equal(symptomGroup("Cojera"), "Cojera");
  });

  it("does not count prevention as a disease", () => {
    assert.equal(symptomGroup("Prevención"), null);
    assert.equal(symptomGroup("Vacuna clostridial"), null);
    assert.equal(symptomGroup("Vacunación"), null);
  });

  it("ranks the diseases by cases and counts the calves they hit", () => {
    const rows = topDiseases([
      { calfId: "a", pathology: "Diarrea", reason: "Diarrea" },
      { calfId: "a", pathology: null, reason: "diarrea leve" },
      { calfId: "b", pathology: null, reason: "Diarrea con sangre" },
      { calfId: "c", pathology: "Neumonía", reason: "Neumonía" },
      { calfId: "d", pathology: "Prevención", reason: "Prevención" },
    ]);
    assert.deepEqual(rows, [
      { label: "Diarrea", cases: 3, calves: 2 },
      { label: "Neumonía / respiratorio", cases: 1, calves: 1 },
    ]);
  });

  it("names an unknown disease once when the pathology and the reason repeat it", () => {
    assert.deepEqual(topDiseases([{ calfId: "a", pathology: "Artritis", reason: "Artritis" }]), [
      { label: "Artritis", cases: 1, calves: 1 },
    ]);
  });

  it("counts guachera deaths per month of the year", () => {
    const terneros = [
      calf({ id: "a", fechaIngresoGuachera: "2026-01-02T08:00:00", fechaMuerte: "2026-01-20T08:00:00" }),
      calf({ id: "b", fechaIngresoGuachera: "2026-02-02T08:00:00", fechaMuerte: "2026-03-05T08:00:00" }),
      calf({ id: "c", fechaIngresoGuachera: "2026-02-02T08:00:00", fechaMuerte: "2026-03-09T08:00:00" }),
      // Died in preparto, before entering guachera: not counted.
      calf({ id: "d", fechaMuerte: "2026-03-01T08:00:00" }),
      // Died in recría: not counted.
      calf({
        id: "e",
        fechaIngresoGuachera: "2026-01-02T08:00:00",
        fechaIngresoRecria: "2026-03-01T08:00:00",
        fechaMuerte: "2026-03-10T08:00:00",
      }),
    ];
    const months = guacheraDeathsByMonth(terneros, 2026);
    assert.equal(months.length, 12);
    assert.deepEqual(months.slice(0, 4).map((m) => [m.label, m.deaths]), [
      ["Ene", 1],
      ["Feb", 0],
      ["Mar", 2],
      ["Abr", 0],
    ]);
  });

  it("counts the successful weanings: calves that left guachera alive in the period", () => {
    const range = { desde: new Date("2026-03-01T00:00:00"), hasta: new Date("2026-04-01T00:00:00") };
    const terneros = [
      calf({ id: "a", fechaIngresoGuachera: "2026-01-02T08:00:00", fechaEgreso: "2026-03-10T08:00:00" }),
      // Left guachera into recría and died there later: still weaned.
      calf({
        id: "b",
        fechaIngresoGuachera: "2026-01-02T08:00:00",
        fechaIngresoRecria: "2026-03-12T08:00:00",
        fechaMuerte: "2026-03-20T08:00:00",
      }),
      calf({ id: "c", fechaIngresoGuachera: "2026-01-02T08:00:00", fechaMuerte: "2026-03-15T08:00:00" }),
      calf({ id: "d", fechaIngresoGuachera: "2026-01-02T08:00:00", fechaEgreso: "2026-02-10T08:00:00" }),
    ];
    assert.deepEqual(weaningSummary(terneros, range), { weaned: 2, diedInGuachera: 1, successPercent: 66.7 });
  });

  it("has no success rate when nobody left or died", () => {
    const range = { desde: new Date("2026-03-01T00:00:00"), hasta: new Date("2026-04-01T00:00:00") };
    assert.deepEqual(weaningSummary([], range), { weaned: 0, diedInGuachera: 0, successPercent: null });
  });
});
