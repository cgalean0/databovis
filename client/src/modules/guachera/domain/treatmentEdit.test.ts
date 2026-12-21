import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ProtocoloMedicamento } from "../../../app/data/clinicalTypes.ts";
import { editedDrugs, shownDrug } from "./treatmentEdit.ts";

const protocol: ProtocoloMedicamento[] = [
  { id: "d1", medicamento: "Amoxicilina", dosis: "5 ml", via: "IM", frecuencia: "c/24h", duracionDias: 3 },
  { id: "d2", medicamento: "Meloxicam", dosis: "2 ml", via: "SC", frecuencia: "c/24h", duracionDias: 1, observaciones: "Con comida" },
  { id: "d3", medicamento: "Vitamina", dosis: "1 ml", via: "IM", frecuencia: "única", duracionDias: 1 },
];

const newId = () => "NEW";

describe("editedDrugs (finding 017-01)", () => {
  it("changing the shown drug's dose keeps every other drug of the protocol as it was", () => {
    const result = editedDrugs(protocol, { ...protocol[0], dosis: "7 ml" }, newId);
    assert.equal(result.length, 3);
    assert.deepEqual(result[0], { ...protocol[0], dosis: "7 ml" });
    assert.deepEqual(result.slice(1), protocol.slice(1));
  });

  it("keeps the shown drug's server id, so its given doses stay", () => {
    const result = editedDrugs(protocol, { ...protocol[0], via: "SC", frecuencia: "c/12h", duracionDias: 5 }, newId);
    assert.equal(result[0].id, "d1");
    assert.equal(result[0].duracionDias, 5);
  });

  it("a single-drug treatment keeps its id and takes the edited values", () => {
    const result = editedDrugs([protocol[0]], { ...protocol[0], medicamento: "Ceftiofur" }, newId);
    assert.deepEqual(result, [{ ...protocol[0], medicamento: "Ceftiofur" }]);
  });

  it("a new treatment gets one new drug", () => {
    const { id: _ignored, ...shown } = protocol[0];
    assert.deepEqual(editedDrugs(undefined, shown, newId), [{ ...shown, id: "NEW" }]);
  });
});

describe("shownDrug (finding 017-01, joined names)", () => {
  it("loads the first drug's own name, not the names of the whole protocol joined", () => {
    const record = { medicamento: "Amoxicilina, Meloxicam, Vitamina", dosis: "5 ml", via: "IM" as const, frecuencia: "c/24h", medicamentos: protocol };
    assert.deepEqual(shownDrug(record), { medicamento: "Amoxicilina", dosis: "5 ml", via: "IM", frecuencia: "c/24h" });
  });

  it("falls back to the record when it has no drug list", () => {
    const record = { medicamento: "Ceftiofur", dosis: "3 ml", via: "SC" as const, frecuencia: "c/12h" };
    assert.deepEqual(shownDrug(record), { medicamento: "Ceftiofur", dosis: "3 ml", via: "SC", frecuencia: "c/12h" });
  });
});
