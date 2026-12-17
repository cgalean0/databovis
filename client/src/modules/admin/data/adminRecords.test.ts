import { it } from "node:test";
import assert from "node:assert/strict";
import type { CalfSummary } from "../../../api/calves.ts";
import { calcularCostos } from "../../../utils/productionCosts.ts";
import { completarRegistros } from "./adminRecords.ts";

const activo: CalfSummary = {
  id: "a", status: "EN_GUACHERA", birthDateTime: "2026-12-01T00:00:00Z",
  admittedAt: "2026-12-02T00:00:00Z", senasaId: "A", sex: "H",
  weightKg: 35, readyByPartero: false, caravana: null,
};
const baja: CalfSummary = { ...activo, id: "b", status: "MUERTO" };
const egreso: CalfSummary = { ...activo, id: "c", status: "EGRESADO_TRANSICION" };
const fecha = "2026-12-03T00:00:00Z";
const rango = { desde: new Date(activo.birthDateTime), hasta: new Date("2026-12-04") };
const diaria = { alimentacion: 10, sanidad: 2 };
const tarifas = { preparto: diaria, guachera: diaria };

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
  const costos = calcularCostos(datos, rango, tarifas);
  assert.equal(costos?.egresos, 1);
  assert.equal(costos?.muertes, 1);
  assert.equal(costos?.total, 84);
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
    assert.equal(calcularCostos(datos, rango, tarifas), null);
  }
});

it("limita los pedidos simultáneos y no lanza otros lotes tras abandonar la vista", async () => {
  const registros = Array.from({ length: 20 }, (_, i) => ({ ...baja, id: String(i) }));
  let pedidos = 0;
  await completarRegistros(registros, async id => {
    pedidos++;
    return { id, status: baja.status, deathAt: fecha, exitedAt: null };
  }, () => pedidos > 0);
  assert.equal(pedidos, 8);
});
