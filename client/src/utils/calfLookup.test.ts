import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lookupCalves, lookupMessage, type LookupCalf } from "./calfLookup.ts";

const calves: LookupCalf[] = [
  { id: "a", senasaId: "AR001A0123", caravana: "CAR-A0123", sex: "M" },
  { id: "b", senasaId: "AR001A1123", caravana: "CAR-A1123", sex: "H" },
  { id: "c", senasaId: "AR001A2123", caravana: "CAR-A2123", sex: "M" },
  { id: "d", senasaId: "0000000456", caravana: null, sex: "H" },
];

describe("lookupCalves (S7)", () => {
  it("asks for at least 3 digits", () => {
    assert.deepEqual(lookupCalves(calves, "12", "M"), { kind: "too-short" });
  });

  it("asks for the sex before searching", () => {
    assert.deepEqual(lookupCalves(calves, "0123", null), { kind: "need-sex" });
  });

  it("finds the one calf whose caravana ends with the digits and has that sex", () => {
    const result = lookupCalves(calves, "0123", "M");
    assert.equal(result.kind, "one");
    assert.equal(result.kind === "one" && result.calf.id, "a");
  });

  it("lists only the matching calves when several end with the digits", () => {
    const result = lookupCalves(calves, "123", "M");
    assert.equal(result.kind, "many");
    assert.deepEqual(result.kind === "many" && result.calves.map((c) => c.id), ["a", "c"]);
  });

  it("ignores letters and dashes the peón may type", () => {
    const result = lookupCalves(calves, " a-0123 ", "M");
    assert.equal(result.kind, "one");
  });

  it("uses the SENASA id when the calf has no caravana", () => {
    const result = lookupCalves(calves, "456", "H");
    assert.equal(result.kind === "one" && result.calf.id, "d");
  });

  it("warns when the digits match but the sex does not", () => {
    const result = lookupCalves(calves, "1123", "M");
    assert.equal(result.kind, "sex-mismatch");
    assert.deepEqual(result.kind === "sex-mismatch" && result.calves.map((c) => c.id), ["b"]);
  });

  it("reports no match", () => {
    assert.deepEqual(lookupCalves(calves, "999", "H"), { kind: "none", digits: "999" });
  });
});

describe("lookupMessage", () => {
  it("says the calf was not found in the area", () => {
    assert.equal(lookupMessage({ kind: "none", digits: "999" }), "No encontramos el ternero …999 en tu área.");
  });

  it("says which sex the calf is registered with", () => {
    const message = lookupMessage({ kind: "sex-mismatch", digits: "1123", calves: [calves[1]] });
    assert.equal(message, "El ternero …1123 figura como Hembra. Revisá el sexo.");
  });
});
