import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ProtocoloSanitario } from "../../../app/data/clinicalTypes.ts";
import { buildProtocolTreatments, buildTreatment, validateTreatment, type TreatmentDraft } from "./health.ts";

let seq = 0;
const ctx = { calfId: "C-9", responsable: "vet@x.com", today: "2026-12-30", newId: () => `T-${++seq}` };
const draft: TreatmentDraft = {
  medicamento: " Florfenicol ",
  dosis: "2 ml",
  via: "IM",
  frecuencia: "c/24h",
  duracionDias: "3",
  motivo: "Neumonía",
  observaciones: "",
};

describe("recría treatments", () => {
  it("requires medicamento, dosis, frecuencia and motivo", () => {
    const errors = validateTreatment({ ...draft, medicamento: " ", dosis: "", frecuencia: "", motivo: "" });
    assert.deepEqual(Object.keys(errors).sort(), ["dosis", "frecuencia", "medicamento", "motivo"]);
    assert.deepEqual(validateTreatment(draft), {});
  });

  it("requires a frequency from the list and a duration of at least 1 day", () => {
    assert.equal(validateTreatment({ ...draft, frecuencia: "cada tanto" }).frecuencia, "La frecuencia no es válida.");
    assert.equal(validateTreatment({ ...draft, frecuencia: "Dosis única" }).frecuencia, undefined);
    for (const duracionDias of ["", "0", "-1", "1.5", "abc"]) {
      assert.equal(validateTreatment({ ...draft, duracionDias }).duracionDias, "La duración debe ser de al menos 1 día.");
    }
    assert.equal(validateTreatment({ ...draft, duracionDias: "1" }).duracionDias, undefined);
  });

  it("carries the manual drug with its duration so the server can build the schedule", () => {
    const record = buildTreatment(draft, ctx);
    assert.deepEqual(
      record.medicamentos?.map((m) => [m.medicamento, m.dosis, m.via, m.frecuencia, m.duracionDias]),
      [["Florfenicol", "2 ml", "IM", "c/24h", 3]]
    );
  });

  it("records a manual treatment tagged RECRIA", () => {
    const record = buildTreatment(draft, ctx);
    assert.equal(record.area, "RECRIA");
    assert.equal(record.terneroId, "C-9");
    assert.equal(record.medicamento, "Florfenicol");
    assert.equal(record.responsable, "vet@x.com");
    assert.equal(record.observaciones, undefined);
  });

  it("applies a protocol as one RECRIA record per drug with its end date", () => {
    const protocolo: ProtocoloSanitario = {
      id: "P-1",
      patologia: "Neumonía",
      prioridadDefault: "ALTA",
      medicamentos: [
        { id: "m1", medicamento: "A", dosis: "1 ml", via: "IM", frecuencia: "c/24h", duracionDias: 4 },
        { id: "m2", medicamento: "B", dosis: "2 ml", via: "SC", frecuencia: "c/48h" },
      ],
    };
    const [a, b] = buildProtocolTreatments(protocolo, ctx);
    assert.equal(a.area, "RECRIA");
    assert.equal(a.protocoloId, "P-1");
    assert.equal(a.prioridad, "ALTA");
    assert.equal(a.fechaFin, "2027-01-03");
    assert.equal(b.fechaFin, undefined);
    assert.notEqual(a.id, b.id);
  });
});
