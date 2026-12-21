import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ClinicalAnimalData } from "../../../app/data/clinicalTypes.ts";
import type { Ternero } from "../../../types/ternero.ts";
import {
  applyWeaning,
  splitWeaned,
  validateGroupEvent,
  weanedCalfIds,
  withGroupTreatments,
  type GroupEvent,
} from "./groupEvents.ts";

const ev = (id: string, type: GroupEvent["type"], calfIds: string[], treatment: string | null = null, appliedAt = "2026-12-20T09:00:00"): GroupEvent => ({
  id, type, calfIds, treatment, appliedAt, performedBy: "vet@campo.com",
});

function empty(terneroId: string): ClinicalAnimalData {
  return { terneroId, tratamientos: [], vacunas: [], pesajes: [], evaluaciones: [], comportamientos: [], proximasAcciones: [] };
}

describe("group events (spec 024 S4)", () => {
  it("a group treatment shows in each animal's timeline as what was applied, on that day", () => {
    const events = [ev("e1", "TRATAMIENTO", ["a", "b"], "Desparasitación", "2026-12-18T08:00:00"), ev("e2", "DESLECHAR", ["a"])];
    for (const id of ["a", "b"]) {
      const data = withGroupTreatments(empty(id), events);
      assert.equal(data.vacunas.length, 1);
      assert.equal(data.vacunas[0].titulo, "Desparasitación");
      assert.equal(data.vacunas[0].observaciones, undefined, "no 'Vacunación en grupo' entry");
      assert.equal(data.vacunas[0].fecha, "2026-12-18T08:00:00");
      assert.equal(data.vacunas[0].responsable, "vet@campo.com");
    }
    assert.equal(withGroupTreatments(empty("c"), events).vacunas.length, 0);
  });

  it("keeps local vaccines and orders all of them by date", () => {
    const local = { ...empty("a"), vacunas: [{ id: "v1", terneroId: "a", nombre: "Local", fecha: "2026-12-19T10:00:00", responsable: "x" }] };
    const data = withGroupTreatments(local, [ev("e1", "TRATAMIENTO", ["a"], "Grupo", "2026-12-18T08:00:00")]);
    assert.deepEqual(data.vacunas.map((v) => v.nombre), ["Grupo", "Local"]);
  });

  it("weaned calves move to DESLECHADO (males) or DESLECHADA (females)", () => {
    const events = [ev("e1", "DESLECHAR", ["m", "h"])];
    assert.deepEqual([...weanedCalfIds(events)].sort(), ["h", "m"]);
    const calves = [
      { id: "m", sexo: "M", etapaActual: "CORRAL" },
      { id: "h", sexo: "H", etapaActual: "TRANSICION" },
      { id: "x", sexo: "M", etapaActual: "CORRAL" },
    ] as Ternero[];
    assert.deepEqual(applyWeaning(calves, events).map((c) => c.etapaActual), ["DESLECHADO", "DESLECHADA", "CORRAL"]);
  });

  it("separates the calves already weaned from the rest of the selection (S6)", () => {
    assert.deepEqual(splitWeaned(["a", "b", "c"], new Set(["b"])), { already: ["b"], rest: ["a", "c"] });
    assert.deepEqual(splitWeaned(["a"], new Set()), { already: [], rest: ["a"] });
  });

  it("validates the event before sending it", () => {
    assert.equal(validateGroupEvent("TRATAMIENTO", [], "Rotavirus"), "Elegí al menos un animal.");
    assert.equal(validateGroupEvent("TRATAMIENTO", ["a"], "  "), "Indicá qué se aplicó.");
    assert.equal(validateGroupEvent("TRATAMIENTO", ["a"], "Desparasitación"), null);
    assert.equal(validateGroupEvent("DESLECHAR", ["a"], ""), null);
  });
});
