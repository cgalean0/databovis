import { ApiRequestError, request } from "../../../api/calves.ts";

const BASE = "/api/v1/guachera";
const put = (body: unknown): RequestInit => ({ method: "PUT", body: JSON.stringify(body) });

export type Toma = "MANANA" | "TARDE";

export interface FeedingDelay {
  calfId: string;
  weeks: number;
}

/** Milk temperature, hour and Brix of one toma (spec 024 S9). */
export interface MilkRecord {
  date: string;
  toma: Toma;
  temperature: number;
  /** "HH:mm" */
  time: string;
  brix: number;
  recordedBy: string;
  recordedAt: string;
}

export interface MilkRecordInput {
  temperature: number;
  time: string;
  brix: number;
}

export function listFeedingDelays(): Promise<FeedingDelay[]> {
  return request<FeedingDelay[]>(`${BASE}/feeding-delays`);
}

/** Weeks 0 removes the delay. */
export function setFeedingDelay(calfId: string, weeks: number, performedBy: string): Promise<FeedingDelay> {
  return request<FeedingDelay>(
    `${BASE}/feeding-delays/${encodeURIComponent(calfId)}`,
    put({ weeks, performedBy }),
  );
}

export function listMilkRecords(date: string): Promise<MilkRecord[]> {
  return request<MilkRecord[]>(`${BASE}/milk-records?date=${encodeURIComponent(date)}`);
}

export function saveMilkRecord(
  date: string,
  toma: Toma,
  input: MilkRecordInput,
  performedBy: string,
): Promise<MilkRecord> {
  return request<MilkRecord>(
    `${BASE}/milk-records/${encodeURIComponent(date)}/${toma}`,
    put({ ...input, performedBy }),
  );
}

/** The server's message when it sent one. */
export function describeMilkError(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.";
}
