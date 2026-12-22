import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Ternero } from "../types/ternero.ts";
import {
  calcularMorbilidad,
  distribucionCausas,
  calcularMortalidad,
  compararMortalidad,
  describirVariacion,
  curvaSupervivencia,
  muertesPorEtapaInterna,
  muertesPorSemanaDeVida,
} from "./adminMetrics.ts";

const HOY = new Date("2026-12-15T12:00:00");

function diasAntes(dias: number, desde: Date = HOY): string {
  return new Date(desde.getTime() - dias * 86_400_000).toISOString();
}

function crearTernero(overrides: Partial<Ternero> = {}): Ternero {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    botonIdentificatorio: "AR001A0001",
    caravana: "C-01",
    fechaNacimiento: diasAntes(5),
    horaParto: "08:00",
    tipoParto: "A0",
    vacaMadre: "AR001A9999",
    peso: 38,
    sexo: "H",
    estadoGeneral: "Estable",
    colorMucosas: "Rosado",
    reflejoSuccion: "Normal",
    dificultadRespiratoria: false,
    debilidad: false,
    malformaciones: false,
    partoDistocico: false,
    calostrado: true,
    calidadCalostro: "",
    horaCalostrado: "08:30",
    tratamientosPreparto: [],
    seParaNormal: true,
    dificultadesPararse: "",
    estadoPreparto: "EN_PREPARTO",
    creadoPor: "partero@campo.com",
    fechaCreacion: diasAntes(5),
    ...overrides,
  };
}

describe("adminMetrics — mortalidad y comparación", () => {
  it("distingue denominador por etapa (Nacieron vs Ingresaron) y no cuenta doble en General", () => {
    const dataset: Ternero[] = [
      // Nacido y muerto en Pre-parto en el mes
      crearTernero({
        id: "1",
        fechaNacimiento: diasAntes(10),
        fechaMuerte: diasAntes(9),
        causaMuerte: "DEBILIDAD_AL_NACER",
      }),
      // Nacido hace 40 días (fuera del mes), ingresado hace 20 días y muerto en Guachera hace 5 días
      crearTernero({
        id: "2",
        fechaNacimiento: diasAntes(40),
        fechaIngresoGuachera: diasAntes(20),
        fechaMuerte: diasAntes(5),
        causaMuerte: "DIARREA",
      }),
      // Nacido en el mes y vivo en Pre-parto
      crearTernero({
        id: "3",
        fechaNacimiento: diasAntes(3),
      }),
      // Ingresado en el mes y vivo en Guachera
      crearTernero({
        id: "4",
        fechaNacimiento: diasAntes(35),
        fechaIngresoGuachera: diasAntes(15),
        estadoPreparto: "INGRESADO",
      }),
    ];

    const preparto = calcularMortalidad(dataset, "PREPARTO", "mensual", HOY);
    assert.equal(preparto.etiquetaBase, "Nacieron");
    assert.equal(preparto.base, 2);
    assert.equal(preparto.muertos, 1);
    assert.equal(preparto.porcentaje, 50);

    const guachera = calcularMortalidad(dataset, "GUACHERA", "mensual", HOY);
    assert.equal(guachera.etiquetaBase, "Ingresaron");
    assert.equal(guachera.base, 2);
    assert.equal(guachera.muertos, 1);
    assert.equal(guachera.porcentaje, 50);

    const general = calcularMortalidad(dataset, "GENERAL", "mensual", HOY);
    assert.equal(general.etiquetaBase, "Nacieron");
    assert.equal(general.base, 2);
    assert.equal(general.muertos, 2);
  });

  it("cuenta Recría aparte: ingresaron a Recría en el período y murieron después de ingresar", () => {
    const dataset: Ternero[] = [
      // Murió en Recría: no es una muerte de Guachera.
      crearTernero({
        id: "r1",
        fechaNacimiento: diasAntes(120),
        fechaIngresoGuachera: diasAntes(119),
        fechaIngresoRecria: diasAntes(20),
        fechaMuerte: diasAntes(4),
        causaMuerte: "NEUMONIA_RESPIRATORIA",
      }),
      // Ingresó a Recría en el período y sigue vivo.
      crearTernero({ id: "r2", fechaNacimiento: diasAntes(80), fechaIngresoGuachera: diasAntes(79), fechaIngresoRecria: diasAntes(10) }),
      // Murió en Guachera.
      crearTernero({ id: "g1", fechaNacimiento: diasAntes(30), fechaIngresoGuachera: diasAntes(29), fechaMuerte: diasAntes(2) }),
    ];

    const recria = calcularMortalidad(dataset, "RECRIA", "mensual", HOY);
    assert.equal(recria.etiquetaBase, "Ingresaron");
    assert.equal(recria.base, 2);
    assert.equal(recria.muertos, 1);
    assert.equal(recria.porcentaje, 50);
    assert.equal(calcularMortalidad(dataset, "GUACHERA", "mensual", HOY).muertos, 1);
    assert.equal(calcularMortalidad(dataset, "GENERAL", "mensual", HOY).muertos, 2);
    assert.deepEqual(calcularMorbilidad(dataset, "RECRIA", "mensual", HOY).ranking.map((r) => r.cantidad), [1]);
  });

  it("compara contra el período anterior y devuelve null si no hubo base previa", () => {
    const sinPrevio = [
      crearTernero({ fechaNacimiento: diasAntes(4), fechaMuerte: diasAntes(2) }),
    ];
    const compVacia = compararMortalidad(sinPrevio, "GENERAL", "mensual", HOY);
    assert.equal(compVacia.variacionPuntos, null);

    const conPrevio = [
      ...sinPrevio,
      // Período anterior (30..60 días atrás)
      crearTernero({ id: "p1", fechaNacimiento: diasAntes(45) }),
      crearTernero({
        id: "p2",
        fechaNacimiento: diasAntes(42),
        fechaMuerte: diasAntes(40),
      }),
    ];
    const comp = compararMortalidad(conPrevio, "GENERAL", "mensual", HOY);
    assert.equal(comp.actual.porcentaje, 100);
    assert.equal(comp.anterior.porcentaje, 50);
    assert.equal(comp.variacionPuntos, 50);
  });

  it("compara cada etapa contra su período anterior y lo describe en puntos", () => {
    const dataset = [
      // Período actual: 1 de 2 ingresados muere en Guachera.
      crearTernero({ id: "a1", fechaNacimiento: diasAntes(12), fechaIngresoGuachera: diasAntes(11), fechaMuerte: diasAntes(3) }),
      crearTernero({ id: "a2", fechaNacimiento: diasAntes(12), fechaIngresoGuachera: diasAntes(11) }),
      // Período anterior: 1 de 4 ingresados muere en Guachera.
      crearTernero({ id: "p1", fechaNacimiento: diasAntes(50), fechaIngresoGuachera: diasAntes(49), fechaMuerte: diasAntes(40) }),
      ...["p2", "p3", "p4"].map((id) => crearTernero({ id, fechaNacimiento: diasAntes(50), fechaIngresoGuachera: diasAntes(49) })),
    ];
    const comp = compararMortalidad(dataset, "GUACHERA", "mensual", HOY);
    assert.equal(comp.variacionPuntos, 25);
    assert.equal(compararMortalidad(dataset, "RECRIA", "mensual", HOY).variacionPuntos, null);

    assert.deepEqual(describirVariacion(25), { texto: "+25.0 pp vs período anterior", tono: "sube" });
    assert.deepEqual(describirVariacion(-1.5), { texto: "-1.5 pp vs período anterior", tono: "baja" });
    assert.deepEqual(describirVariacion(0), { texto: "+0.0 pp vs período anterior", tono: "igual" });
    assert.deepEqual(describirVariacion(null), { texto: "Sin comparación anterior", tono: "igual" });
  });
});

describe("adminMetrics — morbilidad y dos dimensiones de etapa de muerte", () => {
  it("calcula morbilidad y ranking directo desde la categoría estructurada", () => {
    const dataset: Ternero[] = [
      crearTernero({
        id: "1",
        fechaNacimiento: diasAntes(10),
        fechaMuerte: diasAntes(8),
        causaMuerte: "DIARREA",
      }),
      crearTernero({
        id: "2",
        fechaNacimiento: diasAntes(12),
        fechaIngresoGuachera: diasAntes(11),
        fechaMuerte: diasAntes(4),
        causaMuerte: "DIARREA",
      }),
      crearTernero({
        id: "3",
        fechaNacimiento: diasAntes(6),
        fechaMuerte: diasAntes(3),
        causaMuerte: "OTRA",
        detalleMuerte: "Timpanismo",
      }),
      crearTernero({ id: "4", fechaNacimiento: diasAntes(2) }),
    ];

    const general = calcularMorbilidad(dataset, "GENERAL", "mensual", HOY);
    assert.equal(general.base, 4);
    assert.equal(general.conCausa, 3);
    assert.equal(general.porcentaje, 75);
    assert.equal(general.ranking[0].causa, "DIARREA");
    assert.equal(general.ranking[0].cantidad, 2);
    assert.equal(general.ranking[1].causa, "OTRA");
    assert.equal(general.ranking[1].cantidad, 1);
  });

  it("agrupa muertes por semanas de vida distinguiendo Pre-parto vs Guachera", () => {
    const dataset: Ternero[] = [
      // Día 2 de vida en Pre-parto -> Sem 1 Pre-parto
      crearTernero({
        id: "1",
        fechaNacimiento: diasAntes(10),
        fechaMuerte: diasAntes(8),
      }),
      // Día 10 de vida en Guachera -> Sem 2 Guachera
      crearTernero({
        id: "2",
        fechaNacimiento: diasAntes(15),
        fechaIngresoGuachera: diasAntes(13),
        fechaMuerte: diasAntes(5),
      }),
      // Día 60 de vida en Guachera -> Sem 9+ Guachera
      crearTernero({
        id: "3",
        fechaNacimiento: diasAntes(70),
        fechaIngresoGuachera: diasAntes(65),
        fechaMuerte: diasAntes(10),
      }),
    ];

    const semanas = muertesPorSemanaDeVida(dataset, "mensual", HOY);
    assert.equal(semanas.length, 9);
    assert.equal(semanas[0].preparto, 1);
    assert.equal(semanas[0].guachera, 0);
    assert.equal(semanas[1].preparto, 0);
    assert.equal(semanas[1].guachera, 1);
    assert.equal(semanas[8].guachera, 1);
    assert.equal(semanas[8].total, 1);

    // A Recría death goes to its own series, in week 9+.
    const conRecria = muertesPorSemanaDeVida([
      ...dataset,
      crearTernero({ id: "4", fechaNacimiento: diasAntes(100), fechaIngresoGuachera: diasAntes(99), fechaIngresoRecria: diasAntes(40), fechaMuerte: diasAntes(6) }),
    ], "mensual", HOY);
    assert.equal(conRecria[8].recria, 1);
    assert.equal(conRecria[8].guachera, 1);
    assert.equal(conRecria[8].total, 2);
  });

  it("desglosa bajas de Guachera por etapa interna con fallback Otra / sin etapa", () => {
    const dataset: Ternero[] = [
      crearTernero({
        id: "1",
        fechaNacimiento: diasAntes(20),
        fechaIngresoGuachera: diasAntes(18),
        fechaMuerte: diasAntes(5),
        etapaActual: "JAULAS",
      }),
      crearTernero({
        id: "2",
        fechaNacimiento: diasAntes(22),
        fechaIngresoGuachera: diasAntes(19),
        fechaMuerte: diasAntes(3),
        etapaActual: undefined,
      }),
    ];

    const etapas = muertesPorEtapaInterna(dataset, "mensual", HOY);
    assert.equal(etapas.find((e) => e.clave === "JAULAS")?.muertes, 1);
    assert.equal(etapas.find((e) => e.clave === "SIN_ETAPA")?.muertes, 1);
    assert.equal(etapas.find((e) => e.clave === "TRANSICION")?.muertes, 0);
  });
});

describe("adminMetrics — curva de supervivencia", () => {
  it("mantiene la curva monótona no creciente en los 7 hitos definidos", () => {
    const dataset: Ternero[] = [
      crearTernero({ id: "1", fechaNacimiento: diasAntes(25), fechaMuerte: diasAntes(20) }), // día 5
      crearTernero({ id: "2", fechaNacimiento: diasAntes(25), fechaMuerte: diasAntes(10) }), // día 15
      crearTernero({ id: "3", fechaNacimiento: diasAntes(25) }),
      crearTernero({ id: "4", fechaNacimiento: diasAntes(25) }),
    ];

    const res = curvaSupervivencia(dataset, "mensual", HOY);
    assert.deepEqual(
      res.puntos.map((p) => p.dia),
      [0, 7, 14, 21, 30, 45, 60]
    );
    for (let i = 1; i < res.puntos.length; i += 1) {
      assert.ok(res.puntos[i].porcentajeVivo <= res.puntos[i - 1].porcentajeVivo);
    }
    assert.equal(res.puntos[0].porcentajeVivo, 100);
    assert.equal(res.puntos[1].porcentajeVivo, 75);
    assert.equal(res.puntos[3].porcentajeVivo, 50);
    assert.equal(res.tramoMayorCaida?.desdeDia, 0);
    assert.equal(res.tramoMayorCaida?.hastaDia, 7);
  });

  it("devuelve ceros sin romper con conjunto vacío", () => {
    const mort = calcularMortalidad([], "GENERAL", "mensual", HOY);
    const morb = calcularMorbilidad([], "GENERAL", "mensual", HOY);
    const curva = curvaSupervivencia([], "mensual", HOY);
    const semanas = muertesPorSemanaDeVida([], "mensual", HOY);

    assert.equal(mort.porcentaje, 0);
    assert.equal(morb.ranking.length, 0);
    assert.equal(curva.totalCohorte, 0);
    assert.equal(semanas.every((s) => s.total === 0), true);
  });
});

describe("adminMetrics — muertes por causa en el panorama general", () => {
  it("divide por todas las muertes, incluso las que no tienen causa registrada", () => {
    const datos = [
      crearTernero({ fechaMuerte: diasAntes(3), causaMuerte: "DIARREA" }),
      crearTernero({ fechaMuerte: diasAntes(4), causaMuerte: "DIARREA", fechaIngresoGuachera: diasAntes(6) }),
      crearTernero({ fechaMuerte: diasAntes(2), causaMuerte: "NEUMONIA_RESPIRATORIA" }),
      crearTernero({ fechaMuerte: diasAntes(1) }),
      crearTernero({ fechaMuerte: diasAntes(60), causaMuerte: "OTRA" }),
      crearTernero({ fechaNacimiento: diasAntes(7) }),
    ];
    assert.deepEqual(distribucionCausas(datos, "mensual", HOY), [
      { etiqueta: "Diarrea", cantidad: 2, porcentaje: 50 },
      { etiqueta: "Neumonía / respiratoria", cantidad: 1, porcentaje: 25 },
      { etiqueta: "Sin causa registrada", cantidad: 1, porcentaje: 25 },
    ]);
  });

  it("sin muertes no genera porcentajes", () => {
    assert.deepEqual(distribucionCausas([], "mensual", HOY), []);
  });
});
