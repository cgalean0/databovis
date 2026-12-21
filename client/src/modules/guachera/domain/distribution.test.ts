import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DISTRIBUTION_ZONES, calvesInZone, TRANSFER_PAGE_SIZE } from "./distribution.ts";
import type { GuacheraPen } from "./pens.ts";

const calf = (id: string, sexo: "M" | "H", etapaActual: string) => ({ id, sexo, etapaActual });
const pen = (id: string, kind: "MACHOS" | "TRANSICION", calfIds: string[]): GuacheraPen => ({
  id, kind, name: id, capacity: 12, animals: calfIds.length, calfIds, createdBy: "v", createdAt: "2026-12-01",
});

const calves = [
  calf("j1", "H", "JAULAS"),
  calf("t1", "H", "TRANSICION"),
  calf("t2", "H", "TRANSICION"),
  calf("r1", "M", "RECIBIDOR"),
  calf("c1", "M", "CORRAL"),
  calf("c2", "M", "CORRAL"),
  calf("d1", "H", "DESLECHADA"),
];
const pens = [pen("pm1", "MACHOS", ["c1"]), pen("pm2", "MACHOS", ["c2"]), pen("pt1", "TRANSICION", ["t1"])];

describe("Distribution zones (feature 026 S1, S2)", () => {
  it("has no weaned cards and calls the male pens «Corrales machos»", () => {
    assert.deepEqual(
      DISTRIBUTION_ZONES.map((z) => z.label),
      ["Jaulas", "Transición", "Recibidor", "Corrales machos"],
    );
  });

  it("Jaulas and Recibidor go by stage", () => {
    assert.deepEqual(calvesInZone("JAULAS", calves, pens), ["j1"]);
    assert.deepEqual(calvesInZone("RECIBIDOR", calves, pens), ["r1"]);
  });

  it("Corrales machos holds every male pen; Transición only the female pens", () => {
    assert.deepEqual(calvesInZone("CORRALES_MACHOS", calves, pens), ["c1", "c2"]);
    assert.deepEqual(calvesInZone("TRANSICION", calves, pens), ["t1"]);
  });
});

describe("Ready to transfer (feature 026 S5)", () => {
  it("shows 5 per page", () => {
    assert.equal(TRANSFER_PAGE_SIZE, 5);
  });
});
