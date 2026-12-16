import {
  CAUSAS_MUERTE,
  type CausaMuerte,
  type EtapaGuachera,
  type Ternero,
} from "../types/ternero.ts";
import { isDeslechado } from "./stages.ts";

/** Selector de período compartido con la vista de Administración. */
export type PeriodoAdmin = "mensual" | "6-meses" | "anual";

/** Ventana temporal [desde, hasta) terminada en el instante evaluado. */
export interface RangoPeriodo {
  desde: Date;
  hasta: Date;
}

const MESES_POR_PERIODO: Record<PeriodoAdmin, number> = {
  mensual: 1,
  "6-meses": 6,
  anual: 12,
};

const MS_POR_DIA = 86_400_000;
const DIAS_DESLECHE = 56;
const HITOS_SUPERVIVENCIA = [0, 7, 14, 21, 30, 45, 60] as const;

const ETIQUETA_CAUSA = new Map<CausaMuerte, string>(
  CAUSAS_MUERTE.map((c) => [c.valor, c.etiqueta] as const)
);

const ORDEN_CAUSA = new Map<CausaMuerte, number>(
  CAUSAS_MUERTE.map((c, i) => [c.valor, i] as const)
);

export function rangoPeriodo(
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): RangoPeriodo {
  const hasta = new Date(hoy);
  const desde = new Date(hoy);
  desde.setMonth(desde.getMonth() - MESES_POR_PERIODO[periodo]);
  return { desde, hasta };
}

export function rangoPeriodoAnterior(
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): RangoPeriodo {
  const actual = rangoPeriodo(periodo, hoy);
  const duracion = actual.hasta.getTime() - actual.desde.getTime();
  const hastaAnterior = new Date(actual.desde);
  return {
    desde: new Date(hastaAnterior.getTime() - duracion),
    hasta: hastaAnterior,
  };
}

function parseMs(fecha: string | null | undefined): number | null {
  if (!fecha) return null;
  const ms = new Date(fecha).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function estaEnRango(
  fecha: string | null | undefined,
  rango: RangoPeriodo
): boolean {
  const ms = parseMs(fecha);
  if (ms === null) return false;
  return ms >= rango.desde.getTime() && ms < rango.hasta.getTime();
}

function calcularPorcentaje(parte: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((parte / total) * 1000) / 10;
}

function redondearDecimal(valor: number): number {
  return Math.round(valor * 10) / 10;
}

/**
 * Determina la etapa productiva de muerte (D-005):
 * Guachera si murió en o después de `fechaIngresoGuachera`; caso contrario, Pre-parto.
 */
export function murioEnGuachera(ternero: Ternero): boolean {
  const muerteMs = parseMs(ternero.fechaMuerte);
  const ingresoMs = parseMs(ternero.fechaIngresoGuachera);
  if (muerteMs === null || ingresoMs === null) return false;
  return muerteMs >= ingresoMs;
}

export type EtapaMortalidad = "PREPARTO" | "GUACHERA" | "GENERAL";

interface MuertesDelPeriodo {
  todas: Ternero[];
  preparto: Ternero[];
  guachera: Ternero[];
}

function muertesEnRango(
  terneros: Ternero[],
  rango: RangoPeriodo
): MuertesDelPeriodo {
  const todas = terneros.filter((t) => estaEnRango(t.fechaMuerte, rango));
  const guachera = todas.filter(murioEnGuachera);
  const preparto = todas.filter((t) => !murioEnGuachera(t));
  return { todas, preparto, guachera };
}

function muertesDeEtapa(
  muertes: MuertesDelPeriodo,
  etapa: EtapaMortalidad
): Ternero[] {
  if (etapa === "GUACHERA") return muertes.guachera;
  if (etapa === "PREPARTO") return muertes.preparto;
  return muertes.todas;
}

function baseDeEtapa(
  terneros: Ternero[],
  etapa: EtapaMortalidad,
  rango: RangoPeriodo
): { etiquetaBase: "Nacieron" | "Ingresaron"; base: number } {
  if (etapa === "GUACHERA") {
    return {
      etiquetaBase: "Ingresaron",
      base: terneros.filter((t) => estaEnRango(t.fechaIngresoGuachera, rango))
        .length,
    };
  }
  return {
    etiquetaBase: "Nacieron",
    base: terneros.filter((t) => estaEnRango(t.fechaNacimiento, rango)).length,
  };
}

// ── Mortalidad ──────────────────────────────────────────────────────────────

export interface ResumenMortalidad {
  etapa: EtapaMortalidad;
  etiquetaBase: "Nacieron" | "Ingresaron";
  base: number;
  muertos: number;
  porcentaje: number;
}

function calcularMortalidadEnRango(
  terneros: Ternero[],
  etapa: EtapaMortalidad,
  rango: RangoPeriodo
): ResumenMortalidad {
  const muertes = muertesDeEtapa(muertesEnRango(terneros, rango), etapa);
  const { etiquetaBase, base } = baseDeEtapa(terneros, etapa, rango);
  return {
    etapa,
    etiquetaBase,
    base,
    muertos: muertes.length,
    porcentaje: calcularPorcentaje(muertes.length, base),
  };
}

export function calcularMortalidad(
  terneros: Ternero[],
  etapa: EtapaMortalidad,
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): ResumenMortalidad {
  return calcularMortalidadEnRango(
    terneros,
    etapa,
    rangoPeriodo(periodo, hoy)
  );
}

export interface ComparacionMortalidad {
  actual: ResumenMortalidad;
  anterior: ResumenMortalidad;
  /** Diferencia en puntos porcentuales; null cuando no hubo base previa. */
  variacionPuntos: number | null;
}

export function compararMortalidad(
  terneros: Ternero[],
  etapa: EtapaMortalidad,
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): ComparacionMortalidad {
  const actual = calcularMortalidad(terneros, etapa, periodo, hoy);
  const anterior = calcularMortalidadEnRango(
    terneros,
    etapa,
    rangoPeriodoAnterior(periodo, hoy)
  );
  return {
    actual,
    anterior,
    variacionPuntos:
      anterior.base > 0
        ? redondearDecimal(actual.porcentaje - anterior.porcentaje)
        : null,
  };
}

// ── Morbilidad y ranking por causa estructurada ─────────────────────────────

export interface FilaRankingCausa {
  causa: CausaMuerte;
  etiqueta: string;
  cantidad: number;
}

export interface ResumenMorbilidad {
  etapa: EtapaMortalidad;
  etiquetaBase: "Nacieron" | "Ingresaron";
  base: number;
  conCausa: number;
  porcentaje: number;
  ranking: FilaRankingCausa[];
}

export function calcularMorbilidad(
  terneros: Ternero[],
  etapa: EtapaMortalidad,
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): ResumenMorbilidad {
  const rango = rangoPeriodo(periodo, hoy);
  const { etiquetaBase, base } = baseDeEtapa(terneros, etapa, rango);
  const bajas = muertesDeEtapa(muertesEnRango(terneros, rango), etapa);

  const conteo = new Map<CausaMuerte, number>();
  let conCausa = 0;

  for (const baja of bajas) {
    if (!baja.causaMuerte) continue;
    conCausa += 1;
    conteo.set(baja.causaMuerte, (conteo.get(baja.causaMuerte) ?? 0) + 1);
  }

  const ranking: FilaRankingCausa[] = Array.from(conteo.entries())
    .map(([causa, cantidad]) => ({
      causa,
      etiqueta: ETIQUETA_CAUSA.get(causa) ?? causa,
      cantidad,
    }))
    .sort((a, b) => {
      if (b.cantidad !== a.cantidad) return b.cantidad - a.cantidad;
      return (ORDEN_CAUSA.get(a.causa) ?? 99) - (ORDEN_CAUSA.get(b.causa) ?? 99);
    });

  return {
    etapa,
    etiquetaBase,
    base,
    conCausa,
    porcentaje: calcularPorcentaje(conCausa, base),
    ranking,
  };
}

/** Cada causa se expresa sobre todas las bajas, no sobre los nacimientos. */
export function distribucionCausas(
  terneros: Ternero[],
  periodo: PeriodoAdmin,
  hoy: Date
) {
  const { ranking, conCausa } = calcularMorbilidad(terneros, "GENERAL", periodo, hoy);
  const total = muertesEnRango(terneros, rangoPeriodo(periodo, hoy)).todas.length;
  const filas = ranking.map(({ etiqueta, cantidad }) => ({ etiqueta, cantidad }));
  if (total > conCausa) {
    filas.push({ etiqueta: "Sin causa registrada", cantidad: total - conCausa });
  }
  return filas.map(({ etiqueta, cantidad }) => ({
    etiqueta,
    cantidad,
    porcentaje: calcularPorcentaje(cantidad, total),
  }));
}

// ── Muertes por semanas de vida + etapa productiva (D-005) ──────────────────

export interface FilaMuerteSemanaVida {
  semana: number;
  etiqueta: string;
  rangoDias: string;
  preparto: number;
  guachera: number;
  total: number;
}

const BUCKETS_SEMANAS: ReadonlyArray<{
  semana: number;
  etiqueta: string;
  rangoDias: string;
}> = [
  { semana: 1, etiqueta: "Sem 1", rangoDias: "0-6 días" },
  { semana: 2, etiqueta: "Sem 2", rangoDias: "7-13 días" },
  { semana: 3, etiqueta: "Sem 3", rangoDias: "14-20 días" },
  { semana: 4, etiqueta: "Sem 4", rangoDias: "21-27 días" },
  { semana: 5, etiqueta: "Sem 5", rangoDias: "28-34 días" },
  { semana: 6, etiqueta: "Sem 6", rangoDias: "35-41 días" },
  { semana: 7, etiqueta: "Sem 7", rangoDias: "42-48 días" },
  { semana: 8, etiqueta: "Sem 8", rangoDias: "49-55 días" },
  { semana: 9, etiqueta: "Sem 9+", rangoDias: "56+ días" },
];

/**
 * Agrupa las bajas del período por semana de vida desde el nacimiento y
 * distingue cuántas ocurrieron en Pre-parto vs. Guachera (D-005).
 */
export function muertesPorSemanaDeVida(
  terneros: Ternero[],
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): FilaMuerteSemanaVida[] {
  const rango = rangoPeriodo(periodo, hoy);
  const bajas = muertesEnRango(terneros, rango).todas;
  const filas: FilaMuerteSemanaVida[] = BUCKETS_SEMANAS.map((b) => ({
    ...b,
    preparto: 0,
    guachera: 0,
    total: 0,
  }));

  for (const baja of bajas) {
    const nacMs = parseMs(baja.fechaNacimiento);
    const muerteMs = parseMs(baja.fechaMuerte);
    if (nacMs === null || muerteMs === null) continue;

    const dias = Math.max(0, Math.floor((muerteMs - nacMs) / MS_POR_DIA));
    const semana = Math.min(Math.floor(dias / 7) + 1, 9);
    const fila = filas[semana - 1];

    if (murioEnGuachera(baja)) {
      fila.guachera += 1;
    } else {
      fila.preparto += 1;
    }
    fila.total += 1;
  }

  return filas;
}

// ── Curva de supervivencia (0, 7, 14, 21, 30, 45, 60 días) ──────────────────

export interface PuntoSupervivencia {
  dia: number;
  etiqueta: string;
  vivos: number;
  porcentajeVivo: number;
}

export interface TramoMayorCaida {
  desdeDia: number;
  hastaDia: number;
  caidaPuntos: number;
}

export interface ResumenSupervivencia {
  totalCohorte: number;
  puntos: PuntoSupervivencia[];
  tramoMayorCaida: TramoMayorCaida | null;
}

export function curvaSupervivencia(
  terneros: Ternero[],
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): ResumenSupervivencia {
  const rango = rangoPeriodo(periodo, hoy);
  const cohorte = terneros.filter((t) => estaEnRango(t.fechaNacimiento, rango));
  const totalCohorte = cohorte.length;

  const diasMuerte = cohorte.map((t) => {
    const nacMs = parseMs(t.fechaNacimiento);
    const muerteMs = parseMs(t.fechaMuerte);
    if (nacMs === null || muerteMs === null) return null;
    return Math.max(0, (muerteMs - nacMs) / MS_POR_DIA);
  });

  const puntos: PuntoSupervivencia[] = HITOS_SUPERVIVENCIA.map((dia) => {
    if (totalCohorte === 0) {
      return { dia, etiqueta: `Día ${dia}`, vivos: 0, porcentajeVivo: 0 };
    }
    const muertosHastaDia = diasMuerte.filter(
      (d) => d !== null && d <= dia
    ).length;
    const vivos = totalCohorte - muertosHastaDia;
    return {
      dia,
      etiqueta: `Día ${dia}`,
      vivos,
      porcentajeVivo: calcularPorcentaje(vivos, totalCohorte),
    };
  });

  let tramoMayorCaida: TramoMayorCaida | null = null;
  for (let i = 1; i < puntos.length; i += 1) {
    const previo = puntos[i - 1];
    const actual = puntos[i];
    const caida = redondearDecimal(previo.porcentajeVivo - actual.porcentajeVivo);
    if (caida > 0 && (!tramoMayorCaida || caida > tramoMayorCaida.caidaPuntos)) {
      tramoMayorCaida = {
        desdeDia: previo.dia,
        hastaDia: actual.dia,
        caidaPuntos: caida,
      };
    }
  }

  return { totalCohorte, puntos, tramoMayorCaida };
}

// ── Salidas y proyección de desleche (56 días desde ingreso) ────────────────

export interface SemanaProyeccionDesleche {
  etiqueta: string;
  rangoDias: string;
  cantidad: number;
}

export interface ResumenProyeccionDesleche {
  salenEstaSemana: number;
  proximos30Dias: number;
  semanas: SemanaProyeccionDesleche[];
}

function inicioDelDia(fecha: Date): Date {
  const copia = new Date(fecha);
  copia.setHours(0, 0, 0, 0);
  return copia;
}

function esCandidatoADesleche(t: Ternero): boolean {
  if (!t.fechaIngresoGuachera) return false;
  if (t.fechaMuerte) return false;
  if (t.fechaEgreso || t.estadoPreparto === "EGRESADO") return false;
  if (t.etapaActual && isDeslechado(t.etapaActual)) return false;
  return true;
}

/**
 * Estima cuándo cumplen 56 días en Guachera los terneros activos (D-004).
 * Quienes ya cumplieron los 56 días y siguen en Guachera se cuentan en la
 * semana actual (día 0) para mantener coherencia con "Salen esta semana".
 */
export function proyeccionDesleche(
  terneros: Ternero[],
  hoy: Date = new Date()
): ResumenProyeccionDesleche {
  const baseHoy = inicioDelDia(hoy).getTime();
  const semanas: SemanaProyeccionDesleche[] = [
    { etiqueta: "Esta sem.", rangoDias: "0-6 días", cantidad: 0 },
    { etiqueta: "Sem 2", rangoDias: "7-13 días", cantidad: 0 },
    { etiqueta: "Sem 3", rangoDias: "14-20 días", cantidad: 0 },
    { etiqueta: "Sem 4", rangoDias: "21-27 días", cantidad: 0 },
  ];

  let salenEstaSemana = 0;
  let proximos30Dias = 0;

  for (const t of terneros) {
    if (!esCandidatoADesleche(t)) continue;
    const ingresoMs = parseMs(t.fechaIngresoGuachera);
    if (ingresoMs === null) continue;

    const fechaDesleche = inicioDelDia(
      new Date(ingresoMs + DIAS_DESLECHE * MS_POR_DIA)
    ).getTime();
    const diasRestantes = Math.max(
      0,
      Math.round((fechaDesleche - baseHoy) / MS_POR_DIA)
    );

    if (diasRestantes <= 6) {
      salenEstaSemana += 1;
    }
    if (diasRestantes <= 29) {
      proximos30Dias += 1;
    }

    if (diasRestantes <= 27) {
      const idx = Math.floor(diasRestantes / 7);
      semanas[idx].cantidad += 1;
    }
  }

  return { salenEstaSemana, proximos30Dias, semanas };
}

// ── Muertes por etapa interna de Guachera ───────────────────────────────────

export type ClaveEtapaInterna = "JAULAS" | "TRANSICION" | "CORRAL" | "SIN_ETAPA";

export interface FilaEtapaInterna {
  clave: ClaveEtapaInterna;
  etiqueta: string;
  muertes: number;
}

function resolverEtapaInterna(ternero: Ternero): ClaveEtapaInterna {
  const etapa: EtapaGuachera | undefined =
    ternero.historialEtapas?.at(-1)?.hasta ?? ternero.etapaActual;

  if (etapa === "JAULAS") return "JAULAS";
  if (etapa === "TRANSICION") return "TRANSICION";
  if (etapa === "CORRAL") return "CORRAL";
  return "SIN_ETAPA";
}

/**
 * Desglosa las bajas de Guachera por etapa interna (Jaula / Transición / Corral).
 * Mientras el backend no registre la etapa interna al morir, se agrupan en
 * "Otra / sin etapa".
 */
export function muertesPorEtapaInterna(
  terneros: Ternero[],
  periodo: PeriodoAdmin,
  hoy: Date = new Date()
): FilaEtapaInterna[] {
  const rango = rangoPeriodo(periodo, hoy);
  const bajasGuachera = muertesEnRango(terneros, rango).guachera;

  const conteo: Record<ClaveEtapaInterna, number> = {
    JAULAS: 0,
    TRANSICION: 0,
    CORRAL: 0,
    SIN_ETAPA: 0,
  };

  for (const baja of bajasGuachera) {
    conteo[resolverEtapaInterna(baja)] += 1;
  }

  return [
    { clave: "JAULAS", etiqueta: "Jaulas", muertes: conteo.JAULAS },
    { clave: "TRANSICION", etiqueta: "Transición", muertes: conteo.TRANSICION },
    { clave: "CORRAL", etiqueta: "Corral", muertes: conteo.CORRAL },
    {
      clave: "SIN_ETAPA",
      etiqueta: "Otra / sin etapa",
      muertes: conteo.SIN_ETAPA,
    },
  ];
}
