import type { ClinicalAnimalData, VacunaRecord } from "../../../app/data/clinicalTypes.ts";
import type { Ternero } from "../../../types/ternero.ts";

/** Events the vet applies to a group of guachera calves (spec 024 S4). */
export type GroupEventType = "VACUNAR" | "DESLECHAR" | "EGRESAR";

export interface GroupEvent {
  id: string;
  type: GroupEventType;
  vaccine: string | null;
  appliedAt: string;
  performedBy: string;
  calfIds: string[];
}

export const GROUP_EVENT_LABEL: Record<GroupEventType, string> = {
  VACUNAR: "Vacunar",
  DESLECHAR: "Deslechar",
  EGRESAR: "Egresar",
};

/**
 * Adds the group vaccinations of the calf to its clinical data: the vaccine and the date
 * are the same for every animal of the group (L6). Local vaccines stay; all go by date.
 */
export function withGroupVaccines(data: ClinicalAnimalData, events: readonly GroupEvent[]): ClinicalAnimalData {
  const fromGroups: VacunaRecord[] = events
    .filter((e) => e.type === "VACUNAR" && e.calfIds.includes(data.terneroId))
    .map((e) => ({
      id: `grp-${e.id}`,
      terneroId: data.terneroId,
      nombre: e.vaccine ?? "Vacuna",
      fecha: e.appliedAt,
      responsable: e.performedBy,
      observaciones: "Vacunación en grupo",
    }));
  if (fromGroups.length === 0) return data;
  const vacunas = [...data.vacunas, ...fromGroups].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { ...data, vacunas };
}

export function weanedCalfIds(events: readonly GroupEvent[]): Set<string> {
  return new Set(events.filter((e) => e.type === "DESLECHAR").flatMap((e) => e.calfIds));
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
export function validateGroupEvent(type: GroupEventType, calfIds: readonly string[], vaccine: string): string | null {
  if (calfIds.length === 0) return "Elegí al menos un animal.";
  if (type === "VACUNAR" && !vaccine.trim()) return "Indicá la vacuna.";
  return null;
}
