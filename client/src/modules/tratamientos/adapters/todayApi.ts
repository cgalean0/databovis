import { ApiRequestError, request } from "../../../api/calves.ts";
import type { TodayArea, TodayDose } from "../domain/today.ts";

const BASE = "/api/v1/treatments";

export function listToday(area: TodayArea): Promise<TodayDose[]> {
  return request<TodayDose[]>(`${BASE}/today?area=${encodeURIComponent(area)}`);
}

export function markDoseGiven(doseId: string, performedBy: string): Promise<unknown> {
  return request<unknown>(`${BASE}/doses/${encodeURIComponent(doseId)}/given`, {
    method: "POST",
    body: JSON.stringify({ performedBy }),
  });
}

export function describeTodayError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}
