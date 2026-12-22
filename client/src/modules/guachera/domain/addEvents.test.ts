import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ADD_EVENT_OPTIONS, DELAY_OPTIONS, delayLabel } from "./addEvents.ts";

describe("Agregar evento (feature 026 S6)", () => {
  it("offers the feeding delay as an event of the animal", () => {
    assert.deepEqual(
      ADD_EVENT_OPTIONS.map((o) => o.label),
      ["Tratamiento / Protocolo", "Pesaje", "Evaluación", "Atraso de alimentación", "Inmunidad (refractometría)"],
    );
  });

  it("delay goes from none to 3 weeks", () => {
    assert.deepEqual(DELAY_OPTIONS.map((o) => o.label), ["Sin atraso", "1 semana", "2 semanas", "3 semanas"]);
    assert.equal(delayLabel(0), "Sin atraso");
    assert.equal(delayLabel(2), "2 semanas");
  });
});
