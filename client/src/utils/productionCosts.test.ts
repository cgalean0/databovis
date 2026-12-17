import assert from "node:assert/strict";
import { it } from "node:test";
import { rangoPeriodo } from "./adminMetrics.ts";
import { calcularCostos, resumirConsumo, type RegistroCosto } from "./productionCosts.ts";

const diciembre = {
  desde: new Date("2026-12-01T00:00:00"),
  hasta: new Date("2027-01-01T00:00:00"),
};

// Importes ficticios para verificar la aritmética, no tarifas del establecimiento.
const tarifas = {
  preparto: { alimentacion: 4000, sanidad: 1000 },
  guachera: { alimentacion: 8000, sanidad: 2000 },
};

function dia(n: number) {
  return new Date(2026, 11, n).toISOString();
}

function enGuachera(inicio: number): RegistroCosto {
  return { status: "EN_GUACHERA", birthDateTime: dia(inicio), admittedAt: dia(inicio) };
}

function baja(inicio: number, fin: number): RegistroCosto {
  return { ...enGuachera(inicio), status: "MUERTO", deathAt: dia(fin) };
}

it("separa el gasto de diciembre de la pérdida desde el nacimiento (AC-10)", () => {
  const egresos = Array.from({ length: 20 }, (): RegistroCosto => ({
    ...enGuachera(1), status: "EGRESADO_TRANSICION", exitedAt: dia(5),
  }));
  const registros = [
    baja(-6, 4), baja(-4, 3), baja(1, 5),
    ...egresos, enGuachera(21),
  ];
  assert.deepEqual(calcularCostos(registros, diciembre, tarifas), {
    preparto: 0, guachera: 1_000_000, total: 1_000_000,
    muertes: 3, perdidaAcumulada: 210_000, promedioPorMuerte: 70_000,
    egresos: 20, costoPorEgreso: 50_000,
  });
});

it("prorratea ambas etapas sin duplicar el día de ingreso y corta al morir", () => {
  const registro = { ...baja(1, 3), admittedAt: "2026-12-01T12:00:00" };
  assert.deepEqual(calcularCostos([registro], diciembre, tarifas), {
    preparto: 2500, guachera: 15000, total: 17500,
    muertes: 1, perdidaAcumulada: 17500, promedioPorMuerte: 17500,
    egresos: 0, costoPorEgreso: null,
  });
});

it("incluye la muerte al inicio, incluso en Preparto, y excluye el cierre", () => {
  const registros = [
    { ...baja(0, 1), admittedAt: null },
    baja(-2, 0), baja(31, 32),
  ];
  assert.deepEqual(calcularCostos(registros, diciembre, tarifas), {
    preparto: 0, guachera: 10000, total: 10000,
    muertes: 1, perdidaAcumulada: 5000, promedioPorMuerte: 5000,
    egresos: 0, costoPorEgreso: null,
  });
});

it("sin movimientos no inventa promedios ni divide por cero", () => {
  assert.deepEqual(calcularCostos([], diciembre, tarifas), {
    preparto: 0, guachera: 0, total: 0,
    muertes: 0, perdidaAcumulada: 0, promedioPorMuerte: null,
    egresos: 0, costoPorEgreso: null,
  });
});

it("no trata bajas o egresos sin detalle ni fechas incoherentes como datos completos", () => {
  const invalidos: RegistroCosto[] = [
    { ...enGuachera(1), status: "MUERTO" },
    { ...enGuachera(1), status: "EGRESADO_TRANSICION" },
    { ...enGuachera(1), admittedAt: null },
    { ...enGuachera(1), birthDateTime: "inválida" },
    baja(4, 3),
  ];
  for (const registro of invalidos) {
    assert.equal(calcularCostos([registro], diciembre, tarifas), null);
  }
});

it("cuenta cada egreso una vez y reutiliza los tres períodos de Administración", () => {
  const egresado: RegistroCosto = {
    ...enGuachera(0), status: "EGRESADO_TRANSICION", exitedAt: dia(1),
  };
  const noviembre = rangoPeriodo("mensual", new Date(dia(1)));
  const anterior = calcularCostos([egresado], noviembre, tarifas);
  assert.equal(anterior?.total, 10000);
  assert.equal(anterior?.egresos, 0);
  assert.equal(anterior?.costoPorEgreso, null);

  for (const periodo of ["mensual", "6-meses", "anual"] as const) {
    const rango = rangoPeriodo(periodo, diciembre.hasta);
    const resultado = calcularCostos([egresado], rango, tarifas);
    assert.equal(resultado?.egresos, 1);
    assert.equal(resultado?.costoPorEgreso, periodo === "mensual" ? 0 : 10000);
  }
});

it("incluye el Preparto anterior en la pérdida, pero no en el gasto mensual", () => {
  // Nace el 28/11, ingresa el 30/11 y muere el 03/12.
  const registro = { ...baja(-2, 3), admittedAt: dia(0) };
  assert.deepEqual(calcularCostos([registro], diciembre, tarifas), {
    preparto: 0, guachera: 20000, total: 20000,
    muertes: 1, perdidaAcumulada: 40000, promedioPorMuerte: 40000,
    egresos: 0, costoPorEgreso: null,
  });
});

it("no presenta un costo si una tarifa no es un importe válido", () => {
  for (const sanidad of [NaN, Infinity, -1]) {
    const incompletas = { ...tarifas, guachera: { ...tarifas.guachera, sanidad } };
    assert.equal(calcularCostos([enGuachera(1)], diciembre, incompletas), null);
  }
});

it("el subtotal de alimentación solo cuenta Guachera hasta el egreso o la muerte", () => {
  const registros: RegistroCosto[] = [
    { ...baja(-2, 3), admittedAt: dia(0) },
    { ...enGuachera(2), status: "EGRESADO_TRANSICION", exitedAt: dia(3) },
    { ...baja(1, 5), admittedAt: null },
  ];
  assert.deepEqual(resumirConsumo(registros, diciembre, 100), {
    alimentacionGuachera: 300, muertes: 2, egresos: 1,
  });
  assert.equal(resumirConsumo([{ ...baja(1, 2), deathAt: null }], diciembre, 100), null);
});
