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
  it("accepts every calf by default into the chosen pen", () => {
    const plan = receivePlan(group, {}, "p1");
    assert.equal(plan.error, null);
    assert.deepEqual(plan.accepted, ["a", "b"]);
    assert.deepEqual(plan.rejected, []);
  });

  it("rejects the calves marked so, each with its reason", () => {
    const plan = receivePlan(group, { b: { accept: false, reason: " Tos " } }, "p1");
    assert.equal(plan.error, null);
    assert.deepEqual(plan.accepted, ["a"]);
    assert.deepEqual(plan.rejected, [{ calfId: "b", reason: "Tos" }]);
  });

  it("asks for the reason of each rejection, naming the calf", () => {
    assert.equal(
      receivePlan(group, { b: { accept: false, reason: "" } }, "p1").error,
      "Indicá el motivo del rechazo de 0000000002.",
    );
  });

  it("asks for a pen only when some calf is accepted", () => {
    assert.equal(receivePlan(group, {}, "").error, "Elegí el corral del animal.");
    const allRejected = receivePlan(group, { a: { accept: false, reason: "x" }, b: { accept: false, reason: "y" } }, "");
    assert.equal(allRejected.error, null);
  });
});
