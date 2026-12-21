import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FREQUENCY_ERROR,
  DURATION_ERROR,
  TREATMENT_FREQUENCIES,
  frequencyOptions,
  normalizeFrequency,
  validateFrequency,
  validateDurationDays,
} from "./treatmentFrequency.ts";

describe("treatment frequency", () => {
  it("lists the contract options in order", () => {
    assert.deepEqual([...TREATMENT_FREQUENCIES], ["Dosis única", "c/8h", "c/12h", "c/24h", "c/48h", "c/72h"]);
  });

  it("accepts the options and any c/Nh with N in 1..168", () => {
    for (const f of TREATMENT_FREQUENCIES) assert.equal(validateFrequency(f), null);
    assert.equal(validateFrequency("c/1h"), null);
    assert.equal(validateFrequency("c/168h"), null);
  });

  it("rejects anything else with the server message", () => {
    for (const f of ["", "c/0h", "c/169h", "cada 8h", "c/8", "c/-4h"]) {
      assert.equal(validateFrequency(f), "La frecuencia no es válida.");
    }
    assert.equal(FREQUENCY_ERROR, "La frecuencia no es válida.");
  });

  it("normalizes the legacy lowercase single dose", () => {
    assert.equal(normalizeFrequency(" dosis única "), "Dosis única");
    assert.equal(normalizeFrequency("c/12h"), "c/12h");
  });

  it("requires a whole duration of at least 1 day", () => {
    assert.equal(validateDurationDays(1), null);
    assert.equal(validateDurationDays(7), null);
    for (const d of [0, -2, 1.5, Number.NaN]) assert.equal(validateDurationDays(d), "La duración debe ser de al menos 1 día.");
    assert.equal(DURATION_ERROR, "La duración debe ser de al menos 1 día.");
  });

  it("keeps a protocol value outside the list visible as an extra option", () => {
    assert.deepEqual(frequencyOptions("c/24h"), [...TREATMENT_FREQUENCIES]);
    assert.deepEqual(frequencyOptions("c/6h"), [...TREATMENT_FREQUENCIES, "c/6h"]);
    assert.deepEqual(frequencyOptions(""), [...TREATMENT_FREQUENCIES]);
  });
});
