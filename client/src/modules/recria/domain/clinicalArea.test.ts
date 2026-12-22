import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterByArea, recordArea, stampArea } from "../../../app/data/clinicalAreas.ts";
import type { TratamientoRecord } from "../../../app/data/clinicalTypes.ts";
import { clinicalHistory } from "./health.ts";

function treatment(id: string, area?: "GUACHERA" | "RECRIA"): TratamientoRecord {
  return {
    id,
    terneroId: "C-1",
    medicamento: "Florfenicol",
    dosis: "2 ml",
    via: "IM",
    frecuencia: "c/24h",
    fechaInicio: "2026-12-20",
    motivo: "Neumonía",
    responsable: "vet@x.com",
    ...(area ? { area } : {}),
  };
}

describe("clinical record area tagging", () => {
  it("counts legacy records without area as GUACHERA", () => {
    assert.equal(recordArea(treatment("a")), "GUACHERA");
    assert.equal(recordArea(treatment("b", "RECRIA")), "RECRIA");
  });

  it("filters each area's records and keeps legacy ones in guachera", () => {
    const all = [treatment("legacy"), treatment("g", "GUACHERA"), treatment("r", "RECRIA")];
    assert.deepEqual(filterByArea(all, "GUACHERA").map((t) => t.id), ["legacy", "g"]);
    assert.deepEqual(filterByArea(all, "RECRIA").map((t) => t.id), ["r"]);
  });

  it("stamps records with the area without mutating the input", () => {
    const original = treatment("x");
    const [stamped] = stampArea([original], "RECRIA");
    assert.equal(stamped.area, "RECRIA");
    assert.equal(original.area, undefined);
  });
});

describe("recría clinical history carries guachera's (fix)", () => {
  it("lists recría and guachera treatments together, newest first, each with its area", () => {
    const old = { ...treatment("g1", "GUACHERA"), fechaInicio: "2026-10-01" };
    const mid = { ...treatment("g2", "GUACHERA"), fechaInicio: "2026-11-15T10:00:00" };
    const recent = { ...treatment("r1", "RECRIA"), fechaInicio: "2026-12-20" };
    const history = clinicalHistory({ RECRIA: [recent], GUACHERA: [old, mid] });
    assert.deepEqual(
      history.map((h) => [h.id, h.areaLabel]),
      [
        ["r1", "Recría"],
        ["g2", "Guachera"],
        ["g1", "Guachera"],
      ],
    );
  });

  it("is empty when the calf had no treatments in either area", () => {
    assert.deepEqual(clinicalHistory({ RECRIA: [], GUACHERA: [] }), []);
  });
});
