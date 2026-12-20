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
  /** Null for stays that predate pens ("Sin corral"). */
  penId: string | null;
  penNumber: number | null;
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

export interface Reading {
  id: string;
  penId: string;
  score: number;
  note: string | null;
  recordedBy: string;
  recordedAt: string;
}

export interface Diet {
  id: string;
  name: string;
  kgPerAnimalPerDay: number;
}

export interface Pen {
  id: string;
  number: number;
  name: string;
  /** GeoJSON Polygon as text, reserved for the future satellite view; never edited here. */
  location: string | null;
  diet: { id: string; name: string } | null;
  kgPerAnimalPerDay: number | null;
  animals: number;
  dailyRationKg: number;
  lastReading: Reading | null;
}

export interface DietChange {
  id: string;
  penId: string;
  fromDietName: string | null;
  fromKg: number | null;
  toDietName: string;
  toKg: number;
  reason: string | null;
  changedBy: string;
  changedAt: string;
}

export interface PenMove {
  id: string;
  calfId: string;
  fromPenNumber: number | null;
  toPenNumber: number;
  movedBy: string;
  movedAt: string;
}

export interface DietDraft {
  name: string;
  /** Raw text; accepts a decimal comma or point. */
  kgPerAnimalPerDay: string;
}

export interface DietChangeDraft {
  dietId: string;
  kgPerAnimalPerDay: string;
  reason: string;
}

export type DietErrors = Partial<Record<"name" | "kgPerAnimalPerDay", string>>;
export type DietChangeErrors = Partial<Record<"dietId" | "kgPerAnimalPerDay" | "reason", string>>;
