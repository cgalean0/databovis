import type { ClinicalAnimalData, VacunaRecord } from "../../../app/data/clinicalTypes.ts";
import type { Ternero } from "../../../types/ternero.ts";

/** Events the vet applies to a group of guachera calves (spec 024 S4). */
export type GroupEventType = "TRATAMIENTO" | "DESLECHAR" | "EGRESAR";

export interface GroupEvent {
  id: string;
  type: GroupEventType;
  /** What was applied, for TRATAMIENTO. */
  treatment: string | null;
  appliedAt: string;
  performedBy: string;
  calfIds: string[];
}

export const GROUP_EVENT_LABEL: Record<GroupEventType, string> = {
  TRATAMIENTO: "Aplicar tratamiento",
  DESLECHAR: "Deslechar",
  EGRESAR: "Egresar",
};

/**
 * Adds the treatments applied to the calf's group (L8): each calf shows its own entry titled with
 * what was applied, e.g. "Desparasitación", on that day. Local vaccines stay; all go by date.
 */
export function withGroupTreatments(data: ClinicalAnimalData, events: readonly GroupEvent[]): ClinicalAnimalData {
  const applied: VacunaRecord[] = events
    .filter((e) => e.type === "TRATAMIENTO" && e.calfIds.includes(data.terneroId))
    .map((e) => {
      const name = e.treatment ?? "Tratamiento";
      return { id: `grp-${e.id}`, terneroId: data.terneroId, nombre: name, titulo: name, fecha: e.appliedAt, responsable: e.performedBy };
    });
  if (applied.length === 0) return data;
  const vacunas = [...data.vacunas, ...applied].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { ...data, vacunas };
}

export function weanedCalfIds(events: readonly GroupEvent[]): Set<string> {
  return new Set(events.filter((e) => e.type === "DESLECHAR").flatMap((e) => e.calfIds));
}

/**
 * S6: splits a weaning selection into the calves already weaned and the rest, so the vet
 * decides whether it was a mistake (cancel all) or weans only the rest.
 */
export function splitWeaned(calfIds: readonly string[], weaned: ReadonlySet<string>): { already: string[]; rest: string[] } {
  return {
    already: calfIds.filter((id) => weaned.has(id)),
    rest: calfIds.filter((id) => !weaned.has(id)),
  };
}

/** A weaned calf is at stage DESLECHADO (male) or DESLECHADA (female). */
export function applyWeaning(calves: readonly Ternero[], events: readonly GroupEvent[]): Ternero[] {
  const weaned = weanedCalfIds(events);
  if (weaned.size === 0) return [...calves];
  return calves.map((c) => {
    if (!weaned.has(c.id)) return c;
    const stage = c.sexo === "H" ? "DESLECHADA" : "DESLECHADO";
    return c.etapaActual === stage ? c : { ...c, etapaActual: stage };
  });
}

/** Same messages as the server. */
export function validateGroupEvent(type: GroupEventType, calfIds: readonly string[], treatment: string): string | null {
  if (calfIds.length === 0) return "Elegí al menos un animal.";
  if (type === "TRATAMIENTO" && !treatment.trim()) return "Indicá qué se aplicó.";
  return null;
}
