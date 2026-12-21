import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PEN_EVENTS, isNewProtocol, penTreatmentRecords, protocolFromDraft, underEightWeeks } from "./penEvents.ts";
import type { ProtocoloSanitario } from "../../../app/data/clinicalTypes.ts";

const neumonia: ProtocoloSanitario = {
  id: "P1",
  patologia: "Neumonía",
  prioridadDefault: "ALTA",
  medicamentos: [
    { id: "m1", medicamento: "Florfenicol", dosis: "2 ml", via: "IM", frecuencia: "c/48h", duracionDias: 4 },
    { id: "m2", medicamento: "Flunixin", dosis: "2 ml", via: "IM", frecuencia: "c/24h", duracionDias: 3 },
  ],
};

describe("Pen «Aplicar evento» (feature 026 S10)", () => {
  it("offers treatment, feeding delay and exit (exit and weaning are the same)", () => {
    assert.deepEqual(PEN_EVENTS.map((e) => e.label), ["Aplicar tratamiento", "Atraso de alimentación", "Egresar"]);
  });

  it("applies the treatment to each selected calf, with every drug of the protocol", () => {
    let n = 0;
    const records = penTreatmentRecords(
      neumonia,
      ["c1", "c2"],
      { startIso: "2026-12-21T09:00:00.000Z", startDate: "2026-12-21" },
      "vet@campo.com",
      () => `T${++n}`,
    );
    assert.deepEqual(records.map((r) => r.terneroId), ["c1", "c2"]);
    assert.deepEqual(records.map((r) => r.id), ["T1", "T2"]);
    for (const r of records) {
      assert.equal(r.patologia, "Neumonía");
      assert.equal(r.motivo, "Neumonía");
      assert.equal(r.medicamento, "Florfenicol, Flunixin");
      assert.equal(r.dosis, "2 ml");
      assert.equal(r.frecuencia, "c/48h");
      assert.equal(r.fechaInicio, "2026-12-21T09:00:00.000Z");
      // Like the clinical form: local midnight of start + longest drug duration.
      assert.equal(r.fechaFin, new Date(2026, 11, 25).toISOString());
      assert.deepEqual(r.medicamentos?.map((m) => m.medicamento), ["Florfenicol", "Flunixin"]);
    }
  });

  it("a treatment typed by the vet is new unless Clínica already has that name", () => {
    assert.equal(isNewProtocol("Pulgas", [neumonia]), true);
    assert.equal(isNewProtocol("  neumonía ", [neumonia]), false);
  });

  it("a typed treatment becomes a protocol that Clínica can keep", () => {
    const p = protocolFromDraft(
      { name: " Pulgas ", medicamento: " Ivermectina ", dosis: " 1 ml ", via: "SC", frecuencia: "Dosis única", duracionDias: 1 },
      () => "NEW",
    );
    assert.deepEqual(p, {
      id: "NEW",
      patologia: "Pulgas",
      prioridadDefault: "MEDIA",
      medicamentos: [{ id: "NEW-1", medicamento: "Ivermectina", dosis: "1 ml", via: "SC", frecuencia: "Dosis única", duracionDias: 1 }],
    });
  });

  it("lists the calves under 8 weeks since admission, for the exit warning", () => {
    const now = new Date("2026-12-21T12:00:00");
    const calves = [
      { id: "old", fechaIngresoGuachera: "2026-10-20T08:00:00" },
      { id: "young", fechaIngresoGuachera: "2026-12-01T08:00:00" },
      { id: "other", fechaIngresoGuachera: "2026-12-10T08:00:00" },
    ];
    assert.deepEqual(underEightWeeks(calves, ["old", "young"], now).map((c) => c.id), ["young"]);
  });
});
