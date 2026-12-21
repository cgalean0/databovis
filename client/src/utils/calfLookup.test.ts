import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lookupCalves, lookupMessage, type LookupCalf } from "./calfLookup.ts";

const calves: LookupCalf[] = [
  { id: "a", senasaId: "AR001A0123", caravana: "CAR-A0123", sex: "M" },
  { id: "b", senasaId: "AR001A1123", caravana: "CAR-A1123", sex: "H" },
  { id: "c", senasaId: "AR001A2123", caravana: "CAR-A2123", sex: "M" },
  { id: "d", senasaId: "0000000456", caravana: null, sex: "H" },
];

describe("lookupCalves (S7, by number only)", () => {
  it("asks for at least 3 digits", () => {
    assert.deepEqual(lookupCalves(calves, "12"), { kind: "too-short" });
  });

  it("finds the one calf whose caravana ends with the digits, without asking the sex", () => {
    const result = lookupCalves(calves, "0123");
    assert.equal(result.kind, "one");
    assert.equal(result.kind === "one" && result.calf.id, "a");
  });

  it("lists every calf, of either sex, when several end with the digits", () => {
    const result = lookupCalves(calves, "123");
    assert.equal(result.kind, "many");
    assert.deepEqual(result.kind === "many" && result.calves.map((c) => c.id), ["a", "b", "c"]);
  });

  it("ignores letters and dashes the peón may type", () => {
    const result = lookupCalves(calves, " a-0123 ");
    assert.equal(result.kind, "one");
  });

  it("uses the SENASA id when the calf has no caravana", () => {
    const result = lookupCalves(calves, "456");
    assert.equal(result.kind === "one" && result.calf.id, "d");
  });

  it("reports no match", () => {
    assert.deepEqual(lookupCalves(calves, "999"), { kind: "none", digits: "999" });
  });
});

describe("lookupMessage", () => {
  it("says the calf was not found in the area", () => {
    assert.equal(lookupMessage({ kind: "none", digits: "999" }), "No encontramos el ternero …999 en tu área.");
  });

  it("has nothing to say when calves were found", () => {
    assert.equal(lookupMessage({ kind: "many", digits: "123", calves }), null);
  });
});
