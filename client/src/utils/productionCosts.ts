import type { CalfResponse } from "../api/calves.ts";
import type { RangoPeriodo } from "./adminMetrics.ts";

export type RegistroCosto = Pick<CalfResponse, "status" | "birthDateTime" | "admittedAt">
  & Partial<Pick<CalfResponse, "deathAt" | "exitedAt">>;

type TarifaDiaria = { alimentacion: number; sanidad: number };
export type Tarifas = { preparto: TarifaDiaria; guachera: TarifaDiaria };

type Intervalo = { inicio: number; fin: number };
type Permanencia = {
  preparto: Intervalo;
  guachera: Intervalo | null;
  salida: number | null;
};

const MS_POR_DIA = 86_400_000;

function tarifaValida({ alimentacion, sanidad }: TarifaDiaria) {
  return Number.isFinite(alimentacion + sanidad) && alimentacion >= 0 && sanidad >= 0;
}

// El estado viene del listado. Una fecha de salida ausente no implica que siga activo.
function obtenerPermanencia(registro: RegistroCosto): Permanencia | null {
  const { status, birthDateTime, admittedAt, deathAt, exitedAt } = registro;
  if ((status === "MUERTO") !== Boolean(deathAt)) return null;
  if ((status === "EGRESADO_TRANSICION") !== Boolean(exitedAt)) return null;
  if ((status === "EN_GUACHERA" || status === "EGRESADO_TRANSICION") && !admittedAt) {
    return null;
  }


  const nacimiento = Date.parse(birthDateTime);
  const ingreso = admittedAt == null ? null : Date.parse(admittedAt);
  const fechaSalida = deathAt ?? exitedAt;
  const salida = fechaSalida == null ? null : Date.parse(fechaSalida);

  if (!Number.isFinite(nacimiento)) return null;
  if (ingreso !== null && (!Number.isFinite(ingreso) || ingreso < nacimiento)) return null;
  if (salida !== null && (!Number.isFinite(salida) || salida < (ingreso ?? nacimiento))) {
    return null;
  }

  // Una etapa abierta se recorta al cierre de la ventana al calcular su costo.
  const fin = salida ?? Infinity;
  return {
    preparto: { inicio: nacimiento, fin: ingreso ?? fin },
    guachera: ingreso === null ? null : { inicio: ingreso, fin },
    salida,
  };
}

function diasEtapa(etapa: Intervalo | null, ventana: Intervalo) {
  if (!etapa) return 0;
  const inicio = Math.max(etapa.inicio, ventana.inicio);
  const fin = Math.min(etapa.fin, ventana.fin);
  return Math.max(0, fin - inicio) / MS_POR_DIA;
}

function contarDias(registros: readonly RegistroCosto[], rango: RangoPeriodo) {
  const periodo = { inicio: rango.desde.getTime(), fin: rango.hasta.getTime() };
  if (!(periodo.inicio < periodo.fin)) return null;

  let preparto = 0;
  let guachera = 0;
  let egresos = 0;
  let muertes = 0;
  let prepartoMuertos = 0;
  let guacheraMuertos = 0;

  for (const registro of registros) {
    const etapas = obtenerPermanencia(registro);
    if (!etapas) return null;
    preparto += diasEtapa(etapas.preparto, periodo);
    guachera += diasEtapa(etapas.guachera, periodo);

    const { salida } = etapas;
    if (salida === null || salida < periodo.inicio || salida >= periodo.fin) continue;

    if (registro.status === "EGRESADO_TRANSICION") {
      egresos++;
    } else if (registro.status === "MUERTO") {
      muertes++;
      const vida = { inicio: etapas.preparto.inicio, fin: salida };
      prepartoMuertos += diasEtapa(etapas.preparto, vida);
      guacheraMuertos += diasEtapa(etapas.guachera, vida);
    }
  }
  return { preparto, guachera, prepartoMuertos, guacheraMuertos, muertes, egresos };
}

export function resumirConsumo(
  registros: readonly RegistroCosto[],
  rango: RangoPeriodo,
  alimentoDiario: number
) {
  const dias = contarDias(registros, rango);
  if (!dias || !Number.isFinite(alimentoDiario) || alimentoDiario < 0) return null;
  return {
    alimentacionGuachera: dias.guachera * alimentoDiario,
    muertes: dias.muertes,
    egresos: dias.egresos,
  };
}

/** Importes en ARS sin redondear. Un resultado nulo indica datos incompletos o inválidos. */
export function calcularCostos(
  registros: readonly RegistroCosto[],
  rango: RangoPeriodo,
  tarifas: Tarifas
) {
  if (!tarifaValida(tarifas.preparto) || !tarifaValida(tarifas.guachera)) return null;
  const dias = contarDias(registros, rango);
  if (!dias) return null;

  const porDiaPreparto = tarifas.preparto.alimentacion + tarifas.preparto.sanidad;
  const porDiaGuachera = tarifas.guachera.alimentacion + tarifas.guachera.sanidad;
  const preparto = dias.preparto * porDiaPreparto;
  const guachera = dias.guachera * porDiaGuachera;
  const total = preparto + guachera;
  const perdidaAcumulada = dias.prepartoMuertos * porDiaPreparto
    + dias.guacheraMuertos * porDiaGuachera;
  const { muertes, egresos } = dias;
  return {
    preparto, guachera, total, muertes, perdidaAcumulada, egresos,
    promedioPorMuerte: muertes === 0 ? null : perdidaAcumulada / muertes,
    costoPorEgreso: egresos === 0 ? null : total / egresos,
  };
}
