import type { CausaMuerte } from "../types/ternero";

export type CalfStatus = "EN_PREPARTO" | "EN_GUACHERA" | "EGRESADO_TRANSICION" | "EN_RECRIA" | "EGRESADO_RECRIA" | "MUERTO";

export interface CalfSummary {
  id: string;
  senasaId: string;
  status: CalfStatus;
  caravana: string | null;
  sex: string;
  weightKg: number | null;
  birthDateTime: string;
  admittedAt: string | null;
  readyByPartero: boolean;
  /** Finding 023-01: list views (admin transfer report) need these without loading each detail. */
  colostrumGiven?: boolean;
  exitedAt?: string | null;
  /** Feature 027: colostrum Brix recorded at birth, shown in guachera next to the serum Brix. */
  colostrumBrix?: number | null;
}

export interface TreatmentRequest {
  drug: "NIKETAMIDA" | "DEXA" | "METACAM" | "BISOLVON" | "ATB";
  dose: string;
  appliedAt: string;
}

export interface CalfRequest {
  senasaId: string;
  caravana?: string;
  birthDateTime: string;
  birthType: "A0" | "A1" | "A2" | "A3" | "A4" | "A5" | "A6" | "A7" | "A8" | "A9";
  sex: "M" | "H";
  weightKg?: number;
  motherCow: string;
  colostrumGiven: boolean;
  colostrumTime?: string;
  colostrumBrix?: number;
  /** Cow whose colostrum fed the calf: optional, 10-digit SENASA like motherCow. */
  colostrumDonorCow?: string;
  generalState: "ESTABLE" | "DEPRIMIDO" | "CRITICO";
  mucousColor: "ROSADO" | "PALIDO" | "CIANOTICO" | "ICTERICO";
  suctionReflex: "NORMAL" | "DEBIL" | "AUSENTE";
  stands: boolean;
  breathingDifficulty: boolean;
  weakness: boolean;
  malformations: boolean;
  dystocicBirth: boolean;
  notes?: string;
  treatments: TreatmentRequest[];
  createdBy: string;
}

export interface CalfResponse extends CalfSummary {
  birthType: string;
  motherCow: string | null;
  colostrumGiven: boolean;
  colostrumTime: string | null;
  colostrumBrix: number | null;
  colostrumDonorCow?: string | null;
  generalState: string;
  mucousColor: string;
  suctionReflex: string;
  stands: boolean;
  breathingDifficulty: boolean;
  weakness: boolean;
  malformations: boolean;
  dystocicBirth: boolean;
  notes: string | null;
  ageHours: number;
  readyForTransfer: boolean;
  readyForExit: boolean;
  readyByParteroAt: string | null;
  readyByParteroBy: string | null;
  admissionWeightKg: number | null;
  exitedAt: string | null;
  deathAt: string | null;
  deathCategory: CausaMuerte | null;
  deathDetail: string | null;
  createdAt: string;
  /** Pre-parto treatments already given (feature 025); they cannot be changed. */
  treatments?: TreatmentRequest[];
  /**
   * Treatments applied at birth in Pre-parto, read only (spec 025, D-09).
   * Optional: only GET /calves/{id} and the transitions return it, not the lists.
   */
  birthTreatments?: BirthTreatment[];
}

export interface BirthTreatment {
  drug: TreatmentRequest["drug"];
  dose: string;
  /** HH:mm:ss of the birth day. */
  time: string;
}

/** Body of the partero's edit (feature 025): the whole record plus only the treatments to add. */
export type CalfUpdateRequest = Omit<CalfRequest, "createdBy" | "treatments"> & {
  newTreatments: TreatmentRequest[];
  performedBy: string;
};

export interface AdmissionRequest {
  senasaId: string;
  admissionWeightKg?: number | null;
  performedBy: string;
}

export interface ExitRequest {
  at?: string;
  performedBy: string;
}

export interface ApiError {
  message: string;
  status: number;
  timestamp: string;
  path: string;
}

export class ApiRequestError extends Error {
  status: number;
  body: ApiError | null;

  constructor(status: number, body: ApiError | null) {
    super(body?.message ?? `Request failed (${status})`);
    this.status = status;
    this.body = body;
  }
}

async function parseJson<T>(response: Response): Promise<T> {
  // 204 No Content (for example resolving a returned calf) has no body to read.
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });

  if (!response.ok) {
    let body: ApiError | null = null;
    try {
      body = await parseJson<ApiError>(response);
    } catch {
      body = null;
    }
    throw new ApiRequestError(response.status, body);
  }

  return parseJson<T>(response);
}

export function listCalves(status?: CalfStatus): Promise<CalfSummary[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request<CalfSummary[]>(`/api/v1/calves${query}`);
}

export function registerCalf(payload: CalfRequest): Promise<CalfResponse> {
  return request<CalfResponse>("/api/v1/preparto/calves", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCalf(id: string, body: CalfUpdateRequest): Promise<CalfResponse> {
  return request<CalfResponse>(`/api/v1/preparto/calves/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function getReadyForTransfer(): Promise<CalfSummary[]> {
  return request<CalfSummary[]>("/api/v1/guachera/ready-to-admit");
}

export function getCalf(id: string): Promise<CalfResponse> {
  return request<CalfResponse>(`/api/v1/calves/${encodeURIComponent(id)}`);
}

export function markReady(id: string, performedBy: string): Promise<CalfResponse> {
  return request<CalfResponse>(`/api/v1/preparto/calves/${encodeURIComponent(id)}/ready`, {
    method: "POST",
    body: JSON.stringify({ performedBy }),
  });
}

export function admitCalf(id: string, body: AdmissionRequest): Promise<CalfResponse> {
  return request<CalfResponse>(`/api/v1/guachera/calves/${encodeURIComponent(id)}/admission`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function exitCalf(id: string, body: ExitRequest): Promise<CalfResponse> {
  return request<CalfResponse>(`/api/v1/guachera/calves/${encodeURIComponent(id)}/exit`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export interface DeathRequest {
  at: string;
  category: CausaMuerte;
  detail?: string;
  performedBy: string;
}

export function registerDeath(
  id: string,
  payload: DeathRequest
): Promise<CalfResponse> {
  return request<CalfResponse>(
    `/api/v1/calves/${encodeURIComponent(id)}/death`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

/**
 * The partero's death route (feature 025): only accepts a calf still in
 * preparto, so a stale list cannot act on a calf that already left.
 */
export function registerPrepartoDeath(id: string, payload: DeathRequest): Promise<CalfResponse> {
  return request<CalfResponse>(`/api/v1/preparto/calves/${encodeURIComponent(id)}/death`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Spec 024 S7: new caravana and/or botón (SENASA) on the same calf; the history stays. */
export function changeIdentification(
  id: string,
  body: { caravana: string | null; senasaId: string; performedBy: string },
): Promise<CalfResponse> {
  return request<CalfResponse>(`/api/v1/calves/${encodeURIComponent(id)}/identification`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}
