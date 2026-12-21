import { ApiRequestError, request, type CalfResponse, type DeathRequest } from "../../../api/calves.ts";
import type {
  ExitDestinationCode,
  ReadyCalf,
  RecriaCalf,
  Weighing,
} from "../domain/types.ts";

const BASE = "/api/v1/recria";
const calf = (id: string) => `${BASE}/calves/${encodeURIComponent(id)}`;
const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export function listReadyToAdmit(): Promise<ReadyCalf[]> {
  return request<ReadyCalf[]>(`${BASE}/ready-to-admit`);
}

export function admitToRecria(id: string, performedBy: string): Promise<RecriaCalf> {
  return request<RecriaCalf>(`${calf(id)}/admission`, post({ performedBy }));
}

export function listRecriaCalves(): Promise<RecriaCalf[]> {
  return request<RecriaCalf[]>(`${BASE}/calves`);
}

export interface WeighingPayload {
  weighedOn: string;
  weightKg: number;
  performedBy: string;
}

export function registerWeighing(id: string, payload: WeighingPayload): Promise<Weighing> {
  return request<Weighing>(`${calf(id)}/weighings`, post(payload));
}

export function listWeighings(id: string): Promise<Weighing[]> {
  return request<Weighing[]>(`${calf(id)}/weighings`);
}

export function registerRecriaDeath(id: string, payload: DeathRequest): Promise<CalfResponse> {
  return request<CalfResponse>(`${calf(id)}/death`, post(payload));
}

export function exitRecria(
  id: string,
  destination: ExitDestinationCode,
  performedBy: string,
): Promise<RecriaCalf> {
  return request<RecriaCalf>(`${calf(id)}/exit`, post({ destination, performedBy }));
}

/** Server messages (400/403/409) are shown verbatim; anything else is a connection problem. */
export function describeError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}
