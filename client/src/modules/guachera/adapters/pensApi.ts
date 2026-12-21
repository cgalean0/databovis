import { ApiRequestError, request } from "../../../api/calves.ts";
import type { GuacheraPen, GuacheraPenMove, PenKind } from "../domain/pens.ts";

const BASE = "/api/v1/guachera";
const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export function listGuacheraPens(): Promise<GuacheraPen[]> {
  return request<GuacheraPen[]>(`${BASE}/pens`);
}

export function createGuacheraPen(kind: PenKind, name: string, performedBy: string): Promise<GuacheraPen> {
  return request<GuacheraPen>(`${BASE}/pens`, post({ kind, name: name.trim(), performedBy }));
}

/** Puts the calf in the pen, or moves it from the one it is in. */
export function assignCalfToPen(calfId: string, penId: string, performedBy: string): Promise<GuacheraPen> {
  return request<GuacheraPen>(`${BASE}/calves/${encodeURIComponent(calfId)}/pen`, post({ penId, performedBy }));
}

export function listPenMoves(calfId: string): Promise<GuacheraPenMove[]> {
  return request<GuacheraPenMove[]>(`${BASE}/calves/${encodeURIComponent(calfId)}/pen-moves`);
}

export function describePenError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}
