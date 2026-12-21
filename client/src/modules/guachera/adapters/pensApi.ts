import { ApiRequestError, request } from "../../../api/calves.ts";
import type { GuacheraPen, GuacheraPenMove, PenKind } from "../domain/pens.ts";
import type { GroupEvent, GroupEventType } from "../domain/groupEvents.ts";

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

/** Several calves into one pen in one step; the server takes all of them or none (fix). */
export function assignCalvesToPen(penId: string, calfIds: string[], performedBy: string): Promise<GuacheraPen> {
  return request<GuacheraPen>(`${BASE}/pens/${encodeURIComponent(penId)}/calves`, post({ calfIds, performedBy }));
}

export function listPenMoves(calfId: string): Promise<GuacheraPenMove[]> {
  return request<GuacheraPenMove[]>(`${BASE}/calves/${encodeURIComponent(calfId)}/pen-moves`);
}

export function describePenError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}

export interface GroupEventPayload {
  type: GroupEventType;
  calfIds: string[];
  /** What was applied, for TRATAMIENTO. */
  treatment?: string;
  /** Local date-time "YYYY-MM-DDTHH:mm"; now when absent. */
  appliedAt?: string;
  performedBy: string;
  /** EGRESAR: the vet confirmed that calves under 8 weeks leave too (feature 026 S10). */
  confirmUnderAge?: boolean;
}

/** One event for the whole group: same date (and treatment) for every calf (spec 024 S4). */
export function applyGroupEvent(payload: GroupEventPayload): Promise<GroupEvent> {
  return request<GroupEvent>(`${BASE}/group-events`, post(payload));
}

export function listGroupEvents(): Promise<GroupEvent[]> {
  return request<GroupEvent[]>(`${BASE}/group-events`);
}

/** A calf recría rejected, back in guachera with its reason (spec 024 S5). */
export interface GuacheraReturn {
  calfId: string;
  reason: string;
  rejectedBy: string;
  rejectedAt: string;
}

export function listReturns(): Promise<GuacheraReturn[]> {
  return request<GuacheraReturn[]>(`${BASE}/returns`);
}

/** The vet decided on the calf without a pen: it leaves the list. */
export function resolveReturn(calfId: string, performedBy: string): Promise<void> {
  return request<void>(`${BASE}/returns/${encodeURIComponent(calfId)}/resolve`, post({ performedBy }));
}
