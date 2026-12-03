import type { EtapaGuachera, Sexo } from "../types/ternero";

export const STAGE_ORDER: Record<string, EtapaGuachera[]> = {
  H: ["RECIBIDOR", "JAULAS", "TRANSICION", "DESLECHADA"],
  M: ["RECIBIDOR", "CORRAL", "DESLECHADO"],
};

export const STAGE_META: Record<EtapaGuachera, { label: string; cls: string }> = {
  JAULAS: { label: "JAULAS", cls: "bg-blue-100 text-blue-800 border-blue-300" },
  RECIBIDOR: { label: "RECIBIDOR", cls: "bg-blue-100 text-blue-800 border-blue-300" },
  TRANSICION: { label: "TRANSICIÓN", cls: "bg-amber-100 text-amber-800 border-amber-300" },
  CORRAL: { label: "CORRAL", cls: "bg-amber-100 text-amber-800 border-amber-300" },
  DESLECHADA: { label: "DESLECHADA", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  DESLECHADO: { label: "DESLECHADO", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
};

export function getSemanaActual(fechaIngreso: string): number {
  const ingreso = new Date(fechaIngreso);
  const hoy = new Date();
  const diffMs = hoy.getTime() - ingreso.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const semanas = Math.floor(diffDays / 7) + 1;
  return Math.min(semanas, 9);
}

export function canTransition(
  sexo: Sexo,
  desde: EtapaGuachera | null | undefined,
  hasta: EtapaGuachera
): boolean {
  const order = STAGE_ORDER[sexo];
  if (!order) return false;
  if (!desde) return order[0] === hasta;
  const fromIdx = order.indexOf(desde);
  const toIdx = order.indexOf(hasta);
  return toIdx === fromIdx + 1;
}

export function nextStage(
  sexo: Sexo,
  actual: EtapaGuachera
): EtapaGuachera | null {
  const order = STAGE_ORDER[sexo];
  if (!order) return null;
  const idx = order.indexOf(actual);
  if (idx === -1 || idx >= order.length - 1) return null;
  return order[idx + 1];
}

export function isDeslechado(etapa: EtapaGuachera): boolean {
  return etapa === "DESLECHADA" || etapa === "DESLECHADO";
}

export function getSemanaAjustada(
  fechaIngreso: string,
  atrasoSemanas: number
): number {
  const base = getSemanaActual(fechaIngreso);
  return Math.max(1, base - atrasoSemanas);
}
