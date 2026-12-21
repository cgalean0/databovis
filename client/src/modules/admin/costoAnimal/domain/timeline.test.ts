import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isoDateOf, stagesOf, toMs } from "./timeline.ts";

const AT = (text: string) => toMs(`${text}-03:00`);
const NOW = AT("2026-12-21T00:00:00");
const BORN = { birth: "2026-09-28T08:00:00", admittedAt: null, recriaAdmittedAt: null, recriaExitedAt: null, deathAt: null };

describe("etapas de un animal (D-01, R-01)", () => {
  it("un animal activo en Recría tiene las tres etapas y la última termina hoy", () => {
    const spans = stagesOf({ ...BORN, admittedAt: "2026-09-29T00:00:00", recriaAdmittedAt: "2026-11-24T00:00:00" }, NOW);
    assert.deepEqual(spans?.map((s) => [s.stage, s.endedBy]), [["PREPARTO", "next"], ["GUACHERA", "next"], ["RECRIA", "today"]]);
    assert.equal(spans?.[1].end, AT("2026-11-24T00:00:00"));
  });

  it("la muerte corta la etapa en la que estaba (AC-02)", () => {
    const inGuachera = stagesOf({ ...BORN, admittedAt: "2026-09-29T00:00:00", deathAt: "2026-10-09T12:00:00" }, NOW);
    assert.deepEqual(inGuachera?.map((s) => [s.stage, s.endedBy]), [["PREPARTO", "next"], ["GUACHERA", "death"]]);
    assert.equal(inGuachera?.[1].end, AT("2026-10-09T12:00:00"));
    const inPreparto = stagesOf({ ...BORN, deathAt: "2026-09-28T20:00:00" }, NOW);
    assert.deepEqual(inPreparto?.map((s) => [s.stage, s.endedBy]), [["PREPARTO", "death"]]);
  });

  it("el egreso de Recría cierra el recorrido", () => {
    const spans = stagesOf({ ...BORN, admittedAt: "2026-09-29T00:00:00", recriaAdmittedAt: "2026-11-24T00:00:00", recriaExitedAt: "2026-12-10T09:00:00" }, NOW);
    assert.deepEqual(spans?.at(-1), { stage: "RECRIA", start: AT("2026-11-24T00:00:00"), end: AT("2026-12-10T09:00:00"), endedBy: "exit" });
  });

  it("egresado de Guachera sin ingreso a Recría sigue en Transición, que cuenta como Guachera", () => {
    const spans = stagesOf({ ...BORN, admittedAt: "2026-09-29T00:00:00" }, NOW);
    assert.deepEqual(spans?.at(-1), { stage: "GUACHERA", start: AT("2026-09-29T00:00:00"), end: NOW, endedBy: "today" });
  });

  it("con fechas inconsistentes no hay etapas (D-07)", () => {
    assert.equal(stagesOf({ ...BORN, admittedAt: "2026-09-27T00:00:00" }, NOW), null);
    assert.equal(stagesOf({ ...BORN, recriaAdmittedAt: "2026-11-24T00:00:00" }, NOW), null);
    assert.equal(stagesOf({ ...BORN, admittedAt: "2026-09-29T00:00:00", recriaAdmittedAt: "2026-11-24T00:00:00", deathAt: "2026-11-01T00:00:00" }, NOW), null);
    assert.equal(stagesOf({ ...BORN, birth: "fecha" }, NOW), null);
  });
});

describe("fechas del campo", () => {
  it("una fecha del servidor sin zona es hora argentina", () => {
    assert.equal(toMs("2026-12-01T00:00:00"), Date.parse("2026-12-01T03:00:00Z"));
    assert.equal(isoDateOf(toMs("2026-12-01T23:30:00")), "2026-12-01");
  });
});
