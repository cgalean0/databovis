import { CONSUMO_HEMBRAS, CONSUMO_MACHOS } from "../../../utils/consumption.ts";
import { formatAnimalId } from "../../../utils/ids.ts";
import { getSemanaActual, getSemanaAjustada } from "../../../utils/stages.ts";
import type { EtapaGuachera, Sexo } from "../../../types/ternero.ts";
import type { GuacheraPen } from "./pens.ts";

/** Milk order to the dairy (spec 024 S9): liters per toma from the calves now in guachera. */

export const RECIBIDOR_LITERS = 2;
export const MAX_DELAY_WEEKS = 3;
export const TOMAS_PER_DAY = 2;
/** Males without a pen are fed in groups of this size. */
export const LOOSE_GROUP_SIZE = 12;

/** The calf fields the order needs. */
export interface MilkCalf {
  id: string;
  caravana?: string;
  senasaId?: string;
  sexo: Sexo;
  etapaActual?: EtapaGuachera;
  fechaIngresoGuachera?: string;
}

export interface HembraMilkRow {
  calfId: string;
  label: string;
  week: number;
  delay: number;
  adjustedWeek: number;
  litersPerToma: number;
}

export interface MaleGroupMilkRow {
  /** Real pen id, or null for the males without a pen. */
  penId: string | null;
  name: string;
  /** Calves in the group. */
  count: number;
  /** Feeding groups of this row: 1 for a real pen, ceil(count / 12) for "Sin corral". */
  groups: number;
  /** Average week of age. */
  week: number;
  /** Average adjusted week, the one the table is read at. */
  adjustedWeek: number;
  litersPerToma: number;
}

export interface MilkOrder {
  recibidor: { count: number; countHembras: number; countMachos: number; litersPerToma: number };
  hembras: HembraMilkRow[];
  machos: MaleGroupMilkRow[];
  hembrasPerToma: number;
  machosPerToma: number;
  perToma: number;
  perDay: number;
}

export interface MilkOrderInput {
  calves: readonly MilkCalf[];
  pens: readonly Pick<GuacheraPen, "id" | "name" | "calfIds">[];
  /** Weeks of delay per calf id (0 or missing = none). */
  delays: Readonly<Record<string, number>>;
}

const clampWeek = (week: number, table: Record<number, unknown>): number => {
  const max = Math.max(...Object.keys(table).map(Number));
  return Math.min(Math.max(1, week), max);
};

const delayOf = (delays: Readonly<Record<string, number>>, id: string): number =>
  Math.min(MAX_DELAY_WEEKS, Math.max(0, delays[id] ?? 0));

/** Week of age and adjusted week of a calf; without an intake date it counts as week 1. */
function weeksOf(calf: MilkCalf, delay: number): { week: number; adjusted: number } {
  if (!calf.fechaIngresoGuachera) return { week: 1, adjusted: 1 };
  return {
    week: getSemanaActual(calf.fechaIngresoGuachera),
    adjusted: getSemanaAjustada(calf.fechaIngresoGuachera, delay),
  };
}

function maleRow(
  penId: string | null,
  name: string,
  members: readonly MilkCalf[],
  groups: number,
  delays: Readonly<Record<string, number>>,
): MaleGroupMilkRow {
  let weekSum = 0;
  let adjustedSum = 0;
  for (const m of members) {
    const w = weeksOf(m, delayOf(delays, m.id));
    weekSum += w.week;
    adjustedSum += w.adjusted;
  }
  const week = Math.round(weekSum / members.length);
  const adjustedWeek = clampWeek(Math.round(adjustedSum / members.length), CONSUMO_MACHOS);
  return {
    penId,
    name,
    count: members.length,
    groups,
    week,
    adjustedWeek,
    litersPerToma: groups * CONSUMO_MACHOS[adjustedWeek].porToma,
  };
}

export function computeMilkOrder({ calves, pens, delays }: MilkOrderInput): MilkOrder {
  const recibidorCalves = calves.filter((c) => c.etapaActual === "RECIBIDOR");
  const countHembras = recibidorCalves.filter((c) => c.sexo === "H").length;
  const recibidor = {
    count: recibidorCalves.length,
    countHembras,
    countMachos: recibidorCalves.length - countHembras,
    litersPerToma: recibidorCalves.length * RECIBIDOR_LITERS,
  };

  const hembras: HembraMilkRow[] = calves
    .filter((c) => c.sexo === "H" && (c.etapaActual === "JAULAS" || c.etapaActual === "TRANSICION"))
    .map((c) => {
      const delay = delayOf(delays, c.id);
      const { week, adjusted } = weeksOf(c, delay);
      const adjustedWeek = clampWeek(adjusted, CONSUMO_HEMBRAS);
      return {
        calfId: c.id,
        label: formatAnimalId(c.caravana || c.senasaId),
        week,
        delay,
        adjustedWeek,
        litersPerToma: CONSUMO_HEMBRAS[adjustedWeek].porToma,
      };
    });

  const penOfCalf = new Map<string, string>();
  for (const p of pens) for (const id of p.calfIds) penOfCalf.set(id, p.id);
  const males = calves.filter((c) => c.sexo === "M" && c.etapaActual === "CORRAL");
  const machos: MaleGroupMilkRow[] = [];
  for (const p of pens) {
    const members = males.filter((m) => penOfCalf.get(m.id) === p.id);
    if (members.length > 0) machos.push(maleRow(p.id, p.name, members, 1, delays));
  }
  const loose = males.filter((m) => !penOfCalf.has(m.id));
  if (loose.length > 0) {
    machos.push(maleRow(null, "Sin corral", loose, Math.ceil(loose.length / LOOSE_GROUP_SIZE), delays));
  }

  const hembrasPerToma =
    hembras.reduce((s, r) => s + r.litersPerToma, 0) + recibidor.countHembras * RECIBIDOR_LITERS;
  const machosPerToma =
    machos.reduce((s, r) => s + r.litersPerToma, 0) + recibidor.countMachos * RECIBIDOR_LITERS;
  const perToma = hembrasPerToma + machosPerToma;
  return {
    recibidor,
    hembras,
    machos,
    hembrasPerToma,
    machosPerToma,
    perToma,
    perDay: perToma * TOMAS_PER_DAY,
  };
}
