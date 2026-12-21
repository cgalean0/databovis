// Area tagging for clinical records. Records saved before areas existed carry
// no tag and belong to GUACHERA, so no stored data needs rewriting.

export type ClinicalArea = "GUACHERA" | "RECRIA";

export const DEFAULT_CLINICAL_AREA: ClinicalArea = "GUACHERA";

export interface AreaTagged {
  area?: ClinicalArea;
}

export function recordArea(record: AreaTagged): ClinicalArea {
  return record.area ?? DEFAULT_CLINICAL_AREA;
}

export function filterByArea<T extends AreaTagged>(records: readonly T[], area: ClinicalArea): T[] {
  return records.filter((r) => recordArea(r) === area);
}

export function stampArea<T extends AreaTagged>(records: readonly T[], area: ClinicalArea): T[] {
  return records.map((r) => ({ ...r, area }));
}
