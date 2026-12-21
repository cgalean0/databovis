import { ApiRequestError, request } from "../../../api/calves.ts";
import type { Alert, AlertArea, AlertCalf, Symptom } from "../domain/types.ts";

const BASE = "/api/v1/alerts";
const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export interface CreateAlertPayload {
  calfId: string;
  symptoms: Symptom[];
  note?: string;
  performedBy: string;
}

export function createAlert({ note, ...rest }: CreateAlertPayload): Promise<Alert> {
  const trimmed = note?.trim();
  return request<Alert>(BASE, post(trimmed ? { ...rest, note: trimmed } : rest));
}

/** Alerts of an area, newest first; `open` keeps ABIERTA and VISTA. */
export function listAlerts(area: AlertArea, options: { open?: boolean } = {}): Promise<Alert[]> {
  const open = options.open ? "&open=true" : "";
  return request<Alert[]>(`${BASE}?area=${area}${open}`);
}

export function listMyAlerts(email: string): Promise<Alert[]> {
  return request<Alert[]>(`${BASE}?reportedBy=${encodeURIComponent(email)}`);
}

export async function countOpenAlerts(area: AlertArea): Promise<number> {
  const result = await request<{ open: number }>(`${BASE}/count?area=${area}`);
  return result.open;
}

const alertRoute = (id: string) => `${BASE}/${encodeURIComponent(id)}`;

export function markSeen(id: string, performedBy: string): Promise<Alert> {
  return request<Alert>(`${alertRoute(id)}/seen`, post({ performedBy }));
}

export function closeAlert(id: string, note: string, performedBy: string): Promise<Alert> {
  return request<Alert>(`${alertRoute(id)}/close`, post({ note, performedBy }));
}

interface CalfRow {
  id: string;
  senasaId: string;
  caravana: string | null;
  sex: string | null;
}

/** Calves a peón of the area can alert: guachera or recría calves. */
export async function listAlertCalves(area: AlertArea): Promise<AlertCalf[]> {
  const route = area === "GUACHERA" ? "/api/v1/guachera/calves" : "/api/v1/recria/calves";
  const rows = await request<CalfRow[]>(route);
  return rows.map(({ id, senasaId, caravana, sex }) => ({ id, senasaId, caravana, sex: sex ?? null }));
}

/** Server messages (400/403/409) are shown verbatim; anything else is a connection problem. */
export function describeError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}
