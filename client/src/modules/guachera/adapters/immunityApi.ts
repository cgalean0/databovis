import { ApiRequestError, request } from "../../../api/calves.ts";

const BASE = "/api/v1/guachera/immunity";

/** Serum Brix of a calf measured by refractometry (feature 027). */
export interface ImmunityRecord {
  calfId: string;
  serumBrix: number;
  /** Local date-time of the measurement, "YYYY-MM-DDTHH:mm:ss". */
  measuredAt: string;
  recordedBy: string;
  recordedAt: string;
}

export function listImmunityRecords(): Promise<ImmunityRecord[]> {
  return request<ImmunityRecord[]>(BASE);
}

/** One record per calf: recording again replaces it. */
export function saveImmunityRecord(
  calfId: string,
  serumBrix: number,
  measuredAt: string,
  performedBy: string,
): Promise<ImmunityRecord> {
  return request<ImmunityRecord>(`${BASE}/${encodeURIComponent(calfId)}`, {
    method: "PUT",
    body: JSON.stringify({ serumBrix, measuredAt, performedBy }),
  });
}

export function describeImmunityError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}
