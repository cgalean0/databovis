import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dailyRationKg,
  kgLabel,
  parseKg,
  penLabel,
  readingLabel,
  validateDiet,
  validateAdmissionPen,
  validateDietChange,
  validateReadingScore,
} from "./pens.ts";

describe("dailyRationKg (AC-04)", () => {
  it("multiplies kg per animal by the animals", () => {
    assert.equal(dailyRationKg(4, 10), 40);
    assert.equal(dailyRationKg(4.5, 10), 45);
  });
  it("is 0 without diet or without animals", () => {
    assert.equal(dailyRationKg(null, 10), 0);
    assert.equal(dailyRationKg(4, 0), 0);
  });
});

describe("readingLabel", () => {
  it("labels the 1..5 scale", () => {
    assert.equal(readingLabel(1), "Vacío");
    assert.equal(readingLabel(2), "Casi vacío");
    assert.equal(readingLabel(3), "A medias");
    assert.equal(readingLabel(4), "Casi lleno");
    assert.equal(readingLabel(5), "Lleno");
  });
});

describe("validateReadingScore (AC-05)", () => {
  it("accepts 1..5", () => {
    for (const s of [1, 2, 3, 4, 5]) assert.equal(validateReadingScore(s), null);
  });
  it("rejects 0, 6, empty and fractions with the server message", () => {
    const msg = "La lectura debe ser un número del 1 al 5.";
    for (const s of [0, 6, null, 2.5]) assert.equal(validateReadingScore(s), msg);
  });
});

describe("kg parsing and labels", () => {
  it("parses decimal comma and point", () => {
    assert.equal(parseKg("4,5"), 4.5);
    assert.equal(parseKg("4.5"), 4.5);
    assert.equal(parseKg(" "), null);
    assert.equal(parseKg("abc"), null);
  });
  it("formats with a decimal comma and drops useless zeros", () => {
    assert.equal(kgLabel(40), "40 kg");
    assert.equal(kgLabel(4.5), "4,5 kg");
    assert.equal(kgLabel(null), "—");
  });
  it("names a pen", () => {
    assert.equal(penLabel(3), "Corral 3");
    assert.equal(penLabel(null), "Sin corral");
  });
});

describe("validateDiet (R-05)", () => {
  it("requires a name and kg > 0 with the server messages", () => {
    assert.deepEqual(validateDiet({ name: " ", kgPerAnimalPerDay: "4" }), {
      name: "El nombre de la dieta es obligatorio.",
    });
    assert.deepEqual(validateDiet({ name: "Recría inicial", kgPerAnimalPerDay: "0" }), {
      kgPerAnimalPerDay: "Los kg por animal por día deben ser mayores a 0.",
    });
    assert.deepEqual(validateDiet({ name: "Recría inicial", kgPerAnimalPerDay: "" }), {
      kgPerAnimalPerDay: "Los kg por animal por día deben ser mayores a 0.",
    });
    assert.deepEqual(validateDiet({ name: "Recría inicial", kgPerAnimalPerDay: "4,5" }), {});
  });
});

describe("validateDietChange (R-07, AC-06)", () => {
  const ok = { dietId: "d1", kgPerAnimalPerDay: "4,5", reason: "comederos vacíos" };
  it("requires a reason only when the pen already had a diet", () => {
    assert.deepEqual(validateDietChange({ ...ok, reason: "" }, true), {
      reason: "Indicá el motivo del cambio.",
    });
    assert.deepEqual(validateDietChange({ ...ok, reason: "  " }, true), {
      reason: "Indicá el motivo del cambio.",
    });
    assert.deepEqual(validateDietChange({ ...ok, reason: "" }, false), {});
    assert.deepEqual(validateDietChange(ok, true), {});
  });
  it("requires a diet and kg > 0", () => {
    assert.deepEqual(validateDietChange({ ...ok, dietId: "" }, false), { dietId: "Elegí una dieta." });
    assert.deepEqual(validateDietChange({ ...ok, kgPerAnimalPerDay: "-1" }, false), {
      kgPerAnimalPerDay: "Los kg por animal por día deben ser mayores a 0.",
    });
  });
});

describe("validateAdmissionPen (R-02, AC-02)", () => {
  it("requires a pen with the server message", () => {
    assert.equal(validateAdmissionPen(""), "Elegí el corral del animal.");
    assert.equal(validateAdmissionPen("pen-3"), null);
  });
});
