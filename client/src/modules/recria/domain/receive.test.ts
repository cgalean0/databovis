import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ARRIVAL_PAGE_SIZE, arrivalGroups, receivePlan, type ArrivalGroup } from "./receive.ts";

const calf = (id: string, caravana: string | null = null) => ({
  id,
  senasaId: `000000000${id.length}`,
  caravana,
  sex: "M",
  admittedAt: null,
});

const group: ArrivalGroup = {
  groupId: "g1",
  sentBy: "vet@campo.com",
  sentAt: "2026-12-20T09:00:00",
  calves: [calf("a", "0000000011"), calf("b", "0000000022"), calf("c", "0000000033")],
};

describe("recría receives a group (fix: by checkbox, no single arrivals)", () => {
  it("shows 5 calves per page", () => {
    assert.equal(ARRIVAL_PAGE_SIZE, 5);
  });

  it("a calf that came alone is a group of one, never an 'enviados de a uno' list", () => {
    const groups = arrivalGroups([
      group,
      { groupId: null, sentBy: null, sentAt: null, calves: [calf("x"), calf("y")] },
    ]);
    assert.equal(groups.length, 3);
    assert.deepEqual(groups.map((g) => g.calves.map((c) => c.id)), [["a", "b", "c"], ["x"], ["y"]]);
    assert.ok(groups.every((g) => g.key));
    assert.notEqual(groups[1].key, groups[2].key);
  });

  it("admits only the checked calves into the chosen pen; the rest keep waiting", () => {
    const plan = receivePlan(group, { a: { mode: "ingresar", reason: "" }, c: { mode: "ingresar", reason: "" } }, "p1");
    assert.deepEqual(plan, { accepted: ["a", "c"], rejected: [], error: null });
  });

  it("rejects with a reason, together with the admitted ones", () => {
    const plan = receivePlan(group, { a: { mode: "ingresar", reason: "" }, b: { mode: "rechazar", reason: " Diarrea " } }, "p1");
    assert.deepEqual(plan, { accepted: ["a"], rejected: [{ calfId: "b", reason: "Diarrea" }], error: null });
  });

  it("asks for at least one calf, a reason per rejection and the pen", () => {
    assert.equal(receivePlan(group, {}, "p1").error, "Elegí al menos un animal.");
    assert.equal(
      receivePlan(group, { b: { mode: "rechazar", reason: " " } }, "").error,
      "Indicá el motivo del rechazo de 0000000022.",
    );
    assert.equal(receivePlan(group, { a: { mode: "ingresar", reason: "" } }, "").error, "Elegí el corral del animal.");
    assert.equal(receivePlan(group, { b: { mode: "rechazar", reason: "Bajo peso" } }, "").error, null);
  });
});
