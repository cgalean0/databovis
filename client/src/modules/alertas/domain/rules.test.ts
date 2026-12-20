import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  STATUS_LABELS,
  SYMPTOMS,
  MAX_NOTE_LENGTH,
  relativeTime,
  symptomsLabel,
  validateAlert,
  validateClosingNote,
} from "./rules.ts";

describe("symptoms and statuses (R-02, R-07)", () => {
  it("lists the seven symptoms in contract order with their labels", () => {
    assert.deepEqual(
      SYMPTOMS.map((s) => [s.code, s.label]),
      [
        ["NO_COME", "No come"],
        ["DECAIMIENTO", "Decaimiento"],
        ["DIARREA", "Diarrea"],
        ["RESPIRATORIO", "Tos o respiración agitada"],
        ["FIEBRE", "Fiebre o temblor"],
        ["COJERA", "Cojera"],
        ["OTRO", "Otro"],
      ],
    );
  });
  it("labels the statuses", () => {
    assert.deepEqual(STATUS_LABELS, { ABIERTA: "Abierta", VISTA: "Vista", CERRADA: "Cerrada" });
  });
  it("joins symptom labels in list order regardless of input order", () => {
    assert.equal(symptomsLabel(["DIARREA", "NO_COME"]), "No come, Diarrea");
  });
});

describe("validateAlert (R-02, AC-04)", () => {
  const ok = { calfId: "c1", symptoms: ["NO_COME" as const], note: "" };
  it("accepts calf + one symptom with an empty note", () => {
    assert.deepEqual(validateAlert(ok), {});
  });
  it("requires a calf", () => {
    assert.equal(validateAlert({ ...ok, calfId: "" }).calfId, "Elegí el ternero.");
  });
  it("requires at least one symptom", () => {
    assert.equal(validateAlert({ ...ok, symptoms: [] }).symptoms, "Marcá al menos un síntoma.");
  });
  it("requires a note when OTRO is checked, even if blank spaces", () => {
    const draft = { ...ok, symptoms: ["OTRO" as const], note: "   " };
    assert.equal(validateAlert(draft).note, "Contá qué le ves al ternero.");
    assert.deepEqual(validateAlert({ ...draft, note: "Ojo hinchado" }), {});
  });
  it("limits the note to 500 characters", () => {
    assert.equal(MAX_NOTE_LENGTH, 500);
    assert.deepEqual(validateAlert({ ...ok, note: "a".repeat(500) }), {});
    assert.equal(
      validateAlert({ ...ok, note: "a".repeat(501) }).note,
      "La observación admite hasta 500 caracteres.",
    );
  });
});

describe("validateClosingNote (R-05)", () => {
  it("requires a note", () => {
    assert.equal(validateClosingNote("  "), "Escribí cómo se resolvió la alerta.");
    assert.equal(validateClosingNote("tratado con Florfenicol"), null);
  });
});

describe("relativeTime", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  it("shows minutes, hours and days", () => {
    assert.equal(relativeTime(ago(20_000), now), "hace un momento");
    assert.equal(relativeTime(ago(5 * 60_000), now), "hace 5 min");
    assert.equal(relativeTime(ago(3 * 3_600_000), now), "hace 3 h");
    assert.equal(relativeTime(ago(26 * 3_600_000), now), "hace 1 día");
    assert.equal(relativeTime(ago(72 * 3_600_000), now), "hace 3 días");
  });
  it("treats future timestamps (clock skew) as just now", () => {
    assert.equal(relativeTime(ago(-60_000), now), "hace un momento");
  });
});
