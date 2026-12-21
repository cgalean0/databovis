import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ClinicalAnimalData, TratamientoRecord } from "../app/data/clinicalTypes.ts";
import {
  daysBetween,
  legacyRecordToImportItem,
  localDateTimeOf,
  localDateToIso,
  recordToCreateRequest,
  recordToUpdateRequest,
  selectLegacyTreatments,
  startedAtOf,
  toLocalDate,
  treatmentToRecord,
  withoutTreatmentsOfAreas,
  type TreatmentJson,
} from "./treatments.ts";

const NOW = new Date(2026, 11, 20, 10, 30);

const server: TreatmentJson = {
  id: "t-1",
  calfId: "C-1",
  area: "RECRIA",
  pathology: "Neumonía",
  reason: "Fiebre",
  priority: "ALTA",
  protocolId: "PROT-1",
  startedAt: "2026-12-18T13:00:00Z",
  endedOn: "2026-12-22",
  result: "Mejorando",
  notes: "Reposo",
  createdBy: "vet@x.com",
  legacyId: null,
  drugs: [
    { id: "d-1", drug: "Florfenicol", dose: "2 ml", route: "IM", frequency: "c/48h", durationDays: 4, doses: [] },
    { id: "d-2", drug: "Flunixin", dose: "3 ml", route: "SC", frequency: "c/24h", durationDays: 3, doses: [] },
  ],
};

function legacy(overrides: Partial<TratamientoRecord> = {}): TratamientoRecord {
  return {
    id: "TRT-old",
    terneroId: "C-1",
    medicamento: "Enrofloxacina",
    dosis: "5 ml",
    via: "IM",
    frecuencia: "c/12h",
    fechaInicio: new Date(2026, 11, 10, 8, 0).toISOString(),
    fechaFin: new Date(2026, 11, 14, 0, 0).toISOString(),
    motivo: "Diarrea",
    responsable: "vet@x.com",
    ...overrides,
  };
}

describe("treatment mappers", () => {
  it("maps a server treatment to one record with the drugs joined", () => {
    const r = treatmentToRecord(server);
    assert.equal(r.id, "t-1");
    assert.equal(r.area, "RECRIA");
    assert.equal(r.terneroId, "C-1");
    assert.equal(r.medicamento, "Florfenicol, Flunixin");
    assert.equal(r.dosis, "2 ml");
    assert.equal(r.via, "IM");
    assert.equal(r.frecuencia, "c/48h");
    assert.equal(r.fechaInicio, "2026-12-18T13:00:00Z");
    assert.equal(toLocalDate(r.fechaFin ?? ""), "2026-12-22");
    assert.equal(r.resultado, "Mejorando");
    assert.equal(r.motivo, "Fiebre");
    assert.equal(r.patologia, "Neumonía");
    assert.equal(r.prioridad, "ALTA");
    assert.equal(r.protocoloId, "PROT-1");
    assert.equal(r.responsable, "vet@x.com");
    assert.equal(r.observaciones, "Reposo");
    assert.deepEqual(
      r.medicamentos?.map((m) => [m.id, m.medicamento, m.frecuencia, m.duracionDias]),
      [
        ["d-1", "Florfenicol", "c/48h", 4],
        ["d-2", "Flunixin", "c/24h", 3],
      ]
    );
  });

  it("leaves optional fields out when the server has none", () => {
    const r = treatmentToRecord({ ...server, endedOn: null, result: null, notes: null, pathology: null, protocolId: null, priority: null });
    for (const key of ["fechaFin", "resultado", "observaciones", "patologia", "protocoloId", "prioridad"] as const) {
      assert.equal(r[key], undefined);
    }
  });

  it("builds a create request from a multi-drug record, sending no drug ids", () => {
    const record = treatmentToRecord(server);
    const body = recordToCreateRequest({ ...record, id: "local", fechaInicio: "2026-12-18T13:00:00Z" }, "RECRIA", NOW);
    assert.equal(body.calfId, "C-1");
    assert.equal(body.area, "RECRIA");
    assert.equal(body.reason, "Fiebre");
    assert.equal(body.pathology, "Neumonía");
    assert.equal(body.priority, "ALTA");
    assert.equal(body.protocolId, "PROT-1");
    assert.equal(body.startedAt, localDateTimeOf(new Date("2026-12-18T13:00:00Z")));
    assert.equal(body.notes, "Reposo");
    assert.equal(body.performedBy, "vet@x.com");
    assert.deepEqual(body.drugs, [
      { drug: "Florfenicol", dose: "2 ml", route: "IM", frequency: "c/48h", durationDays: 4 },
      { drug: "Flunixin", dose: "3 ml", route: "SC", frequency: "c/24h", durationDays: 3 },
    ]);
  });

  it("builds a single drug from the top-level fields, duration from the dates", () => {
    const body = recordToCreateRequest(legacy({ frecuencia: "dosis única" }), "GUACHERA", NOW);
    assert.deepEqual(body.drugs, [{ drug: "Enrofloxacina", dose: "5 ml", route: "IM", frequency: "Dosis única", durationDays: 4 }]);
  });

  it("uses 1 day when there is no end date", () => {
    assert.equal(recordToCreateRequest(legacy({ fechaFin: undefined }), "GUACHERA", NOW).drugs[0].durationDays, 1);
  });

  it("sends the start as the farm's local date-time (the server keeps it without a zone)", () => {
    assert.equal(startedAtOf("2026-12-20", NOW), localDateTimeOf(NOW));
    assert.equal(startedAtOf("2026-12-18", NOW), "2026-12-18T00:00:00");
    assert.equal(startedAtOf("2026-12-18T08:30:00", NOW), "2026-12-18T08:30:00");
    const instant = new Date("2026-12-18T13:00:00Z");
    assert.equal(startedAtOf("2026-12-18T13:00:00Z", NOW), localDateTimeOf(instant));
    assert.match(localDateTimeOf(instant), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  it("builds an update request keeping only server drug ids, with end day and result", () => {
    const record = { ...treatmentToRecord(server), medicamentos: [...(treatmentToRecord(server).medicamentos ?? []), { id: "PMED-9", medicamento: "Nuevo", dosis: "1 ml", via: "IM" as const, frecuencia: "c/24h", duracionDias: 2 }] };
    const body = recordToUpdateRequest(record, new Set(["d-1", "d-2"]));
    assert.equal(body.endedOn, "2026-12-22");
    assert.equal(body.result, "Mejorando");
    assert.deepEqual(body.drugs.map((d) => d.id), ["d-1", "d-2", undefined]);
    assert.equal(body.drugs[2].drug, "Nuevo");
    assert.equal(body.performedBy, "vet@x.com");
  });

  it("counts whole days between start and end, at least 1", () => {
    assert.equal(daysBetween("2026-12-10", "2026-12-14"), 4);
    assert.equal(daysBetween("2026-12-10", "2026-12-10"), 1);
    assert.equal(daysBetween("2026-12-10", undefined), 1);
  });
});

describe("legacy import", () => {
  it("maps a local record keeping its id as legacyId, result and end day", () => {
    const item = legacyRecordToImportItem(legacy({ resultado: "Curado" }), NOW);
    assert.equal(item.legacyId, "TRT-old");
    assert.equal(item.result, "Curado");
    assert.equal(item.endedOn, "2026-12-14");
    assert.equal(item.drugs[0].durationDays, 4);
    assert.equal(item.drugs[0].frequency, "c/12h");
  });

  it("takes each drug's frequency and duration from medicamentos[] when present", () => {
    const item = legacyRecordToImportItem(
      legacy({
        medicamentos: [
          { id: "p1", medicamento: "A", dosis: "1", via: "IM", frecuencia: "c/8h", duracionDias: 7 },
          { id: "p2", medicamento: "B", dosis: "2", via: "SC", frecuencia: "cada tanto" },
        ],
      }),
      NOW
    );
    assert.deepEqual(item.drugs.map((d) => [d.drug, d.frequency, d.durationDays]), [
      ["A", "c/8h", 7],
      ["B", "cada tanto", 4],
    ]);
    assert.equal(item.drugs[0].id, undefined);
  });

  it("keeps an unparsable frequency text and falls back to a single dose when blank", () => {
    assert.equal(legacyRecordToImportItem(legacy({ frecuencia: "dos veces" }), NOW).drugs[0].frequency, "dos veces");
    assert.equal(legacyRecordToImportItem(legacy({ frecuencia: "  " }), NOW).drugs[0].frequency, "Dosis única");
  });

  it("selects only the treatments of the area, untagged ones counting as GUACHERA", () => {
    const empty = { vacunas: [], pesajes: [], evaluaciones: [], comportamientos: [], proximasAcciones: [] };
    const clinica: Record<string, ClinicalAnimalData> = {
      "C-1": { terneroId: "C-1", ...empty, tratamientos: [legacy({ id: "a" }), legacy({ id: "b", area: "RECRIA" })] },
      "C-2": { terneroId: "C-2", ...empty, tratamientos: [legacy({ id: "c", terneroId: "C-2", area: "GUACHERA" })] },
    };
    assert.deepEqual(selectLegacyTreatments(clinica, "GUACHERA", NOW).ids, ["a", "c"]);
    assert.deepEqual(selectLegacyTreatments(clinica, "RECRIA", NOW).ids, ["b"]);
    const stripped = withoutTreatmentsOfAreas(clinica, new Set(["GUACHERA"] as const));
    assert.deepEqual(stripped["C-1"].tratamientos.map((t) => t.id), ["b"]);
    assert.deepEqual(stripped["C-2"].tratamientos, []);
    assert.equal(clinica["C-1"].tratamientos.length, 2);
  });
});
