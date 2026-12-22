import { it } from "node:test";
import assert from "node:assert/strict";
import type { CalfSummary } from "../../../api/calves.ts";
import { completarRegistros } from "./adminRecords.ts";

const activo: CalfSummary = {
  id: "a", status: "EN_GUACHERA", birthDateTime: "2026-12-01T00:00:00Z",
  admittedAt: "2026-12-02T00:00:00Z", senasaId: "A", sex: "H",
  weightKg: 35, readyByPartero: false, caravana: null,
};
const baja: CalfSummary = { ...activo, id: "b", status: "MUERTO" };
const egreso: CalfSummary = { ...activo, id: "c", status: "EGRESADO_TRANSICION" };
const fecha = "2026-12-03T00:00:00Z";

it("completa solo bajas y egresos y conserva el orden y las fechas de salud", async () => {
  const pedidos: string[] = [];
  const datos = await completarRegistros([activo, baja, egreso], async id => {
    pedidos.push(id);
    return id === baja.id
      ? { id, status: baja.status, deathAt: fecha, exitedAt: null }
      : { id, status: egreso.status, exitedAt: fecha, deathAt: null };
  });
  assert.deepEqual(pedidos, ["b", "c"]);
  assert.deepEqual(datos.map(r => r.id), ["a", "b", "c"]);
  assert.equal(datos[1].deathAt, fecha);
  assert.equal(datos[2].exitedAt, fecha);
});

it("conserva los demás registros si falla una baja o un egreso y no inventa costos", async () => {
  for (const fallo of [baja, egreso]) {
    const datos = await completarRegistros([activo, baja, egreso], async id => {
      if (id === fallo.id) throw new Error("Detalle no disponible");
      return id === baja.id
        ? { id, status: baja.status, deathAt: fecha, exitedAt: null }
        : { id, status: egreso.status, exitedAt: fecha, deathAt: null };
    });
    assert.deepEqual(datos.map(r => r.status), [activo.status, baja.status, egreso.status]);
    assert.equal(datos[0], activo);
    assert.equal(fallo === baja ? datos[2].exitedAt : datos[1].deathAt, fecha);
    // The one that failed stays as listed, without an invented exit or death date.
    assert.equal(datos[fallo === baja ? 1 : 2], fallo);
  }
});

it("lee el ingreso a Recría del detalle de los terneros que pasaron por Recría", async () => {
  const enRecria: CalfSummary = { ...activo, id: "r", status: "EN_RECRIA" };
  const salioDeRecria: CalfSummary = { ...activo, id: "s", status: "EGRESADO_RECRIA" };
  const pedidos: string[] = [];
  const datos = await completarRegistros([activo, enRecria, salioDeRecria], async id => {
    pedidos.push(id);
    return {
      id, status: id === "r" ? enRecria.status : salioDeRecria.status, deathAt: null, exitedAt: fecha,
      events: [{ type: "RECRIA_ADMITTED", at: "2026-12-04T00:00:00Z" }, { type: "RECRIA_ADMITTED", at: "2026-12-05T00:00:00Z" }],
    };
  });
  assert.deepEqual(pedidos, ["r", "s"]);
  assert.equal(datos[0].recriaAdmittedAt, undefined);
  assert.equal(datos[1].recriaAdmittedAt, "2026-12-05T00:00:00Z");
  assert.equal(datos[2].recriaAdmittedAt, "2026-12-05T00:00:00Z");
});

it("limita los pedidos simultáneos y no lanza otros lotes tras abandonar la vista", async () => {
  const registros = Array.from({ length: 20 }, (_, i) => ({ ...baja, id: String(i) }));
  let pedidos = 0;
  await completarRegistros(registros, async id => {
    pedidos++;
    return { id, status: baja.status, deathAt: fecha, exitedAt: null };
  }, () => pedidos > 0);
  assert.equal(pedidos, 16);
});
