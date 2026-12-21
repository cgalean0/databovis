import { ApiRequestError, request, type CalfResponse, type DeathRequest } from "../../../api/calves.ts";
import type {
  Diet,
  DietChange,
  ExitDestinationCode,
  Pen,
  PenMove,
  ReadyCalf,
  Reading,
  RecriaCalf,
  Weighing,
} from "../domain/types.ts";
import type { ArrivalGroup } from "../domain/receive.ts";

const BASE = "/api/v1/recria";
const calf = (id: string) => `${BASE}/calves/${encodeURIComponent(id)}`;
const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export function listReadyToAdmit(): Promise<ReadyCalf[]> {
  return request<ReadyCalf[]>(`${BASE}/ready-to-admit`);
}

export function admitToRecria(id: string, penId: string, performedBy: string): Promise<RecriaCalf> {
  return request<RecriaCalf>(`${calf(id)}/admission`, post({ penId, performedBy }));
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

const pen = (id: string) => `${BASE}/pens/${encodeURIComponent(id)}`;

export function listPens(): Promise<Pen[]> {
  return request<Pen[]>(`${BASE}/pens`);
}

export function listDiets(): Promise<Diet[]> {
  return request<Diet[]>(`${BASE}/diets`);
}

export interface DietPayload {
  name: string;
  kgPerAnimalPerDay: number;
  performedBy: string;
}

export function createDiet(payload: DietPayload): Promise<Diet> {
  return request<Diet>(`${BASE}/diets`, post(payload));
}

export interface DietChangePayload {
  dietId: string;
  kgPerAnimalPerDay: number;
  reason: string;
  performedBy: string;
}

export function changePenDiet(penId: string, payload: DietChangePayload): Promise<Pen> {
  return request<Pen>(`${pen(penId)}/diet`, { method: "PUT", body: JSON.stringify(payload) });
}

export function listDietChanges(penId: string): Promise<DietChange[]> {
  return request<DietChange[]>(`${pen(penId)}/diet-changes`);
}

export interface ReadingPayload {
  score: number;
  note?: string;
  performedBy: string;
}

export function registerReading(penId: string, payload: ReadingPayload): Promise<Reading> {
  return request<Reading>(`${pen(penId)}/readings`, post(payload));
}

export function listReadings(penId: string): Promise<Reading[]> {
  return request<Reading[]>(`${pen(penId)}/readings`);
}

export function moveCalfToPen(id: string, penId: string, performedBy: string): Promise<RecriaCalf> {
  return request<RecriaCalf>(`${calf(id)}/pen`, post({ penId, performedBy }));
}

export function listPenMoves(id: string): Promise<PenMove[]> {
  return request<PenMove[]>(`${calf(id)}/pen-moves`);
}

/** Server messages (400/403/409) are shown verbatim; anything else is a connection problem. */
export function describeError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}

/** Spec 024 S5: what guachera sent, by transfer group. */
export function listArrivals(): Promise<ArrivalGroup[]> {
  return request<ArrivalGroup[]>(`${BASE}/arrivals`);
}

export interface ReceivePayload {
  penId?: string;
  accepted: string[];
  rejected: { calfId: string; reason: string }[];
  performedBy: string;
}

/** Accepts calves into one pen and rejects others with their reason; rejected ones go back to guachera. */
export function receiveArrivals(payload: ReceivePayload): Promise<{ admitted: number; rejected: number }> {
  return request<{ admitted: number; rejected: number }>(`${BASE}/arrivals/receive`, post(payload));
}
