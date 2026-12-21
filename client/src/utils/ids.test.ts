import { test } from "node:test";
import assert from "node:assert/strict";
import { animalNumber, animalNumberKind, formatAnimalId } from "./ids.ts";

test("formatAnimalId keeps the significant digits, at least four", () => {
  assert.equal(formatAnimalId("0000000444"), "0444");
  assert.equal(formatAnimalId("0000012345"), "12345");
  assert.equal(formatAnimalId(null), "—");
});

test("animalNumber prefers the caravana and formats it like the button", () => {
  assert.equal(animalNumber({ caravana: "0000000027", senasaId: "0000000999" }), "0027");
  assert.equal(animalNumber({ caravana: " 5667 ", senasaId: "0000000999" }), "5667");
});

test("animalNumber falls back to the button when there is no caravana", () => {
  assert.equal(animalNumber({ caravana: "", senasaId: "0000000444" }), "0444");
  assert.equal(animalNumber({ caravana: null, senasaId: null }), "—");
});

test("animalNumberKind names which identifier is shown", () => {
  assert.equal(animalNumberKind({ caravana: "27", senasaId: "0000000444" }), "Caravana");
  assert.equal(animalNumberKind({ caravana: "  ", senasaId: "0000000444" }), "Botón");
});
