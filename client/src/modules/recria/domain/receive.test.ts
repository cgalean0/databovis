import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { receivePlan, type ArrivalGroup } from "./receive.ts";

const group: ArrivalGroup = {
  groupId: "g1",
  sentBy: "vet@campo.com",
  sentAt: "2026-12-20T09:00:00",
  calves: [
    { id: "a", senasaId: "0000000001", caravana: "CAR-1", sex: "M", admittedAt: null },
    { id: "b", senasaId: "0000000002", caravana: null, sex: "M", admittedAt: null },
  ],
};

describe("recría receives a group (spec 024 S5)", () => {
  const ok = { accept: true, reason: "", idOk: true };

  it("accepts every corroborated calf into the chosen pen", () => {
    const plan = receivePlan(group, { a: ok, b: ok }, "p1");
    assert.equal(plan.error, null);
    assert.deepEqual(plan.accepted, ["a", "b"]);
    assert.deepEqual(plan.rejected, []);
    assert.deepEqual(plan.idChanges, []);
  });

  it("asks to corroborate the caravana and botón of each accepted calf (S7)", () => {
    assert.equal(receivePlan(group, { a: ok }, "p1").error, "Corroborá la caravana y el botón de 0000000002.");
  });

  it("a calf that lost its caravana or botón gets the new numbers before it is admitted (S7)", () => {
    const plan = receivePlan(group, { a: { accept: true, reason: "", idOk: false, newCaravana: "CAR-9", newSenasa: "" }, b: ok }, "p1");
    assert.equal(plan.error, null);
    assert.deepEqual(plan.idChanges, [{ calfId: "a", caravana: "CAR-9", senasaId: "0000000001" }]);
    assert.equal(
      receivePlan(group, { a: { accept: true, reason: "", idOk: false }, b: ok }, "p1").error,
      "CAR-1: Ingresá la caravana o el botón nuevo.",
    );
  });

  it("rejects the calves marked so, each with its reason", () => {
    const plan = receivePlan(group, { a: ok, b: { accept: false, reason: " Tos " } }, "p1");
    assert.equal(plan.error, null);
    assert.deepEqual(plan.accepted, ["a"]);
    assert.deepEqual(plan.rejected, [{ calfId: "b", reason: "Tos" }]);
  });

  it("asks for the reason of each rejection, naming the calf", () => {
    assert.equal(
      receivePlan(group, { a: ok, b: { accept: false, reason: "" } }, "p1").error,
      "Indicá el motivo del rechazo de 0000000002.",
    );
  });

  it("asks for a pen only when some calf is accepted", () => {
    assert.equal(receivePlan(group, { a: ok, b: ok }, "").error, "Elegí el corral del animal.");
    const allRejected = receivePlan(group, { a: { accept: false, reason: "x" }, b: { accept: false, reason: "y" } }, "");
    assert.equal(allRejected.error, null);
  });
});
