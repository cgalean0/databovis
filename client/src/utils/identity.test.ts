import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { identityChange } from "./identity.ts";

const current = { caravana: "1234567890", senasaId: "0000000001" };

describe("identity change on admission (spec 024 S7)", () => {
  it("replaces a lost caravana and botón with new numbers", () => {
    assert.deepEqual(identityChange(current, " 9999999999 ", "0000000099"), {
      error: null,
      change: { caravana: "9999999999", senasaId: "0000000099" },
    });
  });

  it("keeps the number that was not lost", () => {
    assert.deepEqual(identityChange(current, "", "0000000099").change, { caravana: "1234567890", senasaId: "0000000099" });
    assert.deepEqual(identityChange(current, "5555", "").change, { caravana: "5555", senasaId: "0000000001" });
  });

  it("does not check the format of a botón that was kept", () => {
    assert.deepEqual(identityChange({ caravana: "C1", senasaId: "AR001A0004" }, "C2", "").change, { caravana: "C2", senasaId: "AR001A0004" });
  });

  it("asks for a new number, a valid botón, and an actual change", () => {
    assert.equal(identityChange(current, " ", "").error, "Ingresá la caravana o el botón nuevo.");
    assert.equal(identityChange(current, "", "123").error, "El SENASA no cumple el formato de RF-01.");
    assert.equal(identityChange(current, "1234567890", "0000000001").error, "La identificación no cambió.");
  });
});
