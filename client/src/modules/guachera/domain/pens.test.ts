import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Ternero } from "../../../types/ternero.ts";
import {
  PEN_CAPACITY,
  applyPenStages,
  addToBatch,
  readPenDraft,
  writePenDraft,
  assignableCalves,
  freePlaces,
  penOf,
  validatePenName,
  weekOfLife,
  weekRangeLabel,
  type GuacheraPen,
} from "./pens.ts";

const now = new Date(2026, 11, 20, 12, 0);

function calf(id: string, sexo: "M" | "H", bornDaysAgo: number, etapaActual?: string): Ternero {
  const born = new Date(now.getTime() - bornDaysAgo * 86_400_000).toISOString();
  return { id, sexo, fechaNacimiento: born, etapaActual } as Ternero;
}

function pen(id: string, kind: "MACHOS" | "TRANSICION", calfIds: string[]): GuacheraPen {
  return { id, kind, name: id, capacity: 12, animals: calfIds.length, calfIds, createdBy: "v@c.com", createdAt: "" };
}

describe("guachera pens (spec 024 S1-S3)", () => {
  it("a pen holds 12 animals", () => {
    assert.equal(PEN_CAPACITY, 12);
  });

  it("counts the week of life from the birth date", () => {
    assert.equal(weekOfLife(calf("a", "M", 0).fechaNacimiento, now), 1);
    assert.equal(weekOfLife(calf("a", "M", 7).fechaNacimiento, now), 2);
    assert.equal(weekOfLife(calf("a", "M", 20).fechaNacimiento, now), 3);
  });

  it("labels the week range of a pen's animals", () => {
    assert.equal(weekRangeLabel([], now), "Sin animales");
    assert.equal(weekRangeLabel([calf("a", "M", 15), calf("b", "M", 16)], now), "Semana 3");
    assert.equal(weekRangeLabel([calf("a", "M", 8), calf("b", "M", 22)], now), "Semanas 2–4");
  });

  it("offers only guachera calves of the pen's sex that are not already in it", () => {
    const calves = [calf("m1", "M", 10), calf("m2", "M", 10), calf("h1", "H", 10)];
    const males = pen("A", "MACHOS", ["m1"]);
    assert.deepEqual(assignableCalves(calves, males).map((c) => c.id), ["m2"]);
    assert.deepEqual(assignableCalves(calves, pen("T", "TRANSICION", [])).map((c) => c.id), ["h1"]);
  });

  it("finds the pen of a calf", () => {
    const pens = [pen("A", "MACHOS", ["m1"]), pen("B", "MACHOS", ["m2"])];
    assert.equal(penOf(pens, "m2")?.id, "B");
    assert.equal(penOf(pens, "zz"), null);
  });

  it("derives the stage from the pen: CORRAL for males, TRANSICION for females", () => {
    const calves = [calf("m1", "M", 10, "RECIBIDOR"), calf("h1", "H", 10, "JAULAS"), calf("m2", "M", 10, "RECIBIDOR")];
    const pens = [pen("A", "MACHOS", ["m1"]), pen("T", "TRANSICION", ["h1"])];
    const result = applyPenStages(calves, pens);
    assert.deepEqual(result.map((c) => c.etapaActual), ["CORRAL", "TRANSICION", "RECIBIDOR"]);
    assert.equal(result[2], calves[2], "calves outside a pen are returned as they were");
  });

  it("requires a pen name of up to 60 characters", () => {
    assert.equal(validatePenName("  "), "Poné un nombre al corral.");
    assert.equal(validatePenName("x".repeat(61)), "El nombre del corral no puede superar los 60 caracteres.");
    assert.equal(validatePenName("Machos semana 3"), null);
  });

  it("rejects a pen name already in use, ignoring case and extra spaces (fix)", () => {
    const pens = [pen("A", "MACHOS", []), { ...pen("B", "TRANSICION", []), name: "Corral 23" }];
    assert.equal(validatePenName("  corral   23 ", pens), "Ya existe un corral llamado «Corral 23».");
    assert.equal(validatePenName("Corral 24", pens), null);
  });

  it("collects several calves for one pen, up to its free places (fix)", () => {
    const almostFull = pen("A", "MACHOS", Array.from({ length: 10 }, (_, i) => `x${i}`));
    assert.equal(freePlaces(almostFull), 2);
    assert.deepEqual(addToBatch([], "m1", almostFull), { ids: ["m1"], error: null });
    assert.deepEqual(addToBatch(["m1"], "m1", almostFull), { ids: ["m1"], error: null });
    assert.deepEqual(addToBatch(["m1", "m2"], "m3", almostFull), {
      ids: ["m1", "m2"],
      error: "El corral tiene lugar para 2 animales más.",
    });
  });
});

describe("pen draft kept while the vet looks elsewhere (fix)", () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
  };

  it("keeps the open pen and each pen's list of calves to add", () => {
    const storage = memory();
    writePenDraft({ openPenId: "A", batches: { A: ["m1", "m2"] } }, storage);
    assert.deepEqual(readPenDraft(storage), { openPenId: "A", batches: { A: ["m1", "m2"] } });
  });

  it("starts empty when nothing was kept or the stored value is broken", () => {
    const storage = memory();
    assert.deepEqual(readPenDraft(storage), { openPenId: null, batches: {} });
    storage.setItem("databovis.guachera.penDraft.v1", "{nope");
    assert.deepEqual(readPenDraft(storage), { openPenId: null, batches: {} });
  });
});
