import type { EtapaGuachera, Ternero } from "../../../types/ternero.ts";

/** Guachera pens created by the vet (spec 024): males, or females in transition. */
export type PenKind = "MACHOS" | "TRANSICION";

export interface GuacheraPen {
  id: string;
  kind: PenKind;
  name: string;
  capacity: number;
  animals: number;
  /** Calves currently in the pen, in the order they joined. */
  calfIds: string[];
  createdBy: string;
  createdAt: string;
}

export interface GuacheraPenMove {
  id: string;
  calfId: string;
  fromPenId: string | null;
  fromPenName: string | null;
  toPenId: string;
  toPenName: string;
  movedBy: string;
  movedAt: string;
}

/** Most animals in a pen (spec 024 S1); the server enforces it too. */
export const PEN_CAPACITY = 12;

export const PEN_KIND_LABEL: Record<PenKind, string> = {
  MACHOS: "Machos",
  TRANSICION: "Transición (hembras)",
};

const SEX_OF: Record<PenKind, "M" | "H"> = { MACHOS: "M", TRANSICION: "H" };
const STAGE_OF: Record<PenKind, EtapaGuachera> = { MACHOS: "CORRAL", TRANSICION: "TRANSICION" };

const DAY_MS = 86_400_000;

/** Week of life from the birth date: days 0–6 are week 1. */
export function weekOfLife(fechaNacimiento: string, now: Date = new Date()): number {
  const born = new Date(fechaNacimiento).getTime();
  if (Number.isNaN(born)) return 0;
  return Math.max(1, Math.floor((now.getTime() - born) / DAY_MS / 7) + 1);
}

/** "Semana 3" or "Semanas 2–4": groups should share the week of life (spec 024). */
export function weekRangeLabel(calves: readonly Ternero[], now: Date = new Date()): string {
  const weeks = calves.map((c) => weekOfLife(c.fechaNacimiento, now)).filter((w) => w > 0);
  if (weeks.length === 0) return "Sin animales";
  const min = Math.min(...weeks);
  const max = Math.max(...weeks);
  return min === max ? `Semana ${min}` : `Semanas ${min}–${max}`;
}

/** Calves that can go to the pen: the pen's sex and not already in it. */
export function assignableCalves(calves: readonly Ternero[], pen: GuacheraPen): Ternero[] {
  const inPen = new Set(pen.calfIds);
  return calves.filter((c) => c.sexo === SEX_OF[pen.kind] && !inPen.has(c.id));
}

export function penOf(pens: readonly GuacheraPen[], calfId: string): GuacheraPen | null {
  return pens.find((p) => p.calfIds.includes(calfId)) ?? null;
}

/** In the app, a calf in a pen is at the pen's stage: CORRAL (males) or TRANSICION (females). */
export function applyPenStages(calves: readonly Ternero[], pens: readonly GuacheraPen[]): Ternero[] {
  const stageById = new Map<string, EtapaGuachera>();
  for (const pen of pens) for (const id of pen.calfIds) stageById.set(id, STAGE_OF[pen.kind]);
  return calves.map((c) => {
    const stage = stageById.get(c.id);
    return stage && c.etapaActual !== stage ? { ...c, etapaActual: stage } : c;
  });
}

/** Same messages as the server. */
export function validatePenName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Poné un nombre al corral.";
  if (trimmed.length > 60) return "El nombre del corral no puede superar los 60 caracteres.";
  return null;
}
