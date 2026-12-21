import type { EtapaGuachera } from "../../../types/ternero.ts";
import type { GuacheraPen, PenKind } from "./pens.ts";

/** A card of the overview's "Distribución" (feature 026 S1, S2). */
export type ZoneId = "JAULAS" | "TRANSICION" | "RECIBIDOR" | "CORRALES_MACHOS";

export interface DistributionZone {
  id: ZoneId;
  label: string;
  sex: "H" | "M";
  /** Calves of the zone come from this stage, or from every pen of this kind. */
  source: { stage: EtapaGuachera } | { penKind: PenKind };
}

/** Weaned calves have no card: they are about to leave (feature 026 S2). */
export const DISTRIBUTION_ZONES: readonly DistributionZone[] = [
  { id: "JAULAS", label: "Jaulas", sex: "H", source: { stage: "JAULAS" } },
  { id: "TRANSICION", label: "Transición", sex: "H", source: { penKind: "TRANSICION" } },
  { id: "RECIBIDOR", label: "Recibidor", sex: "M", source: { stage: "RECIBIDOR" } },
  { id: "CORRALES_MACHOS", label: "Corrales machos", sex: "M", source: { penKind: "MACHOS" } },
];

/** Ready-to-transfer list page size (feature 026 S5). */
export const TRANSFER_PAGE_SIZE = 5;

export function zoneById(id: ZoneId): DistributionZone {
  const zone = DISTRIBUTION_ZONES.find((z) => z.id === id);
  if (!zone) throw new Error(`Unknown zone ${id}`);
  return zone;
}

/**
 * Ids of the calves of a zone. "Transición" and "Corrales machos" are pens:
 * every pen of that kind, males' pens and females' pens kept apart (feature 026 L3).
 */
export function calvesInZone(
  id: ZoneId,
  calves: readonly { id: string; etapaActual?: string }[],
  pens: readonly GuacheraPen[],
): string[] {
  const { source } = zoneById(id);
  if ("stage" in source) return calves.filter((c) => c.etapaActual === source.stage).map((c) => c.id);
  const inPens = new Set(pens.filter((p) => p.kind === source.penKind).flatMap((p) => p.calfIds));
  return calves.filter((c) => inPens.has(c.id)).map((c) => c.id);
}
