/** Where a calf goes when it leaves recría (mirrors the backend `ExitDestination`). */
export type ExitDestinationCode = "SERVICIO" | "FEEDLOT";

/** A calf inside recría with its latest weighing (`GET /api/v1/recria/calves`). */
export interface RecriaCalf {
  id: string;
  senasaId: string;
  caravana: string | null;
  sex: string;
  status: string;
  birthDateTime: string;
  admittedAt: string | null;
  lastWeightKg: number | null;
  lastWeighedOn: string | null;
  dailyGainKg: number | null;
}

/** A calf waiting in guachera to be admitted (`GET /api/v1/recria/ready-to-admit`). */
export interface ReadyCalf {
  id: string;
  senasaId: string;
  caravana: string | null;
  sex: string;
  admittedAt: string | null;
}

export interface Weighing {
  id: string;
  calfId: string;
  weighedOn: string;
  weightKg: number;
  dailyGainKg: number | null;
  recordedBy: string;
  recordedAt: string;
}

export interface WeighingDraft {
  /** Raw text typed by the user; accepts a decimal comma or point. */
  weightKg: string;
  /** ISO date (yyyy-mm-dd). */
  weighedOn: string;
}

export type WeighingField = "weightKg" | "weighedOn";
export type WeighingErrors = Partial<Record<WeighingField, string>>;
