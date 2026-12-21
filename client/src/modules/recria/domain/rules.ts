import type { ExitDestinationCode, WeighingDraft, WeighingErrors } from "./types.ts";

export const EXIT_DESTINATIONS: ReadonlyArray<{ value: ExitDestinationCode; label: string }> = [
  { value: "SERVICIO", label: "Servicio / vaquillona" },
  { value: "FEEDLOT", label: "Feedlot" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function toComma(value: number, digits: number): string {
  return value.toFixed(digits).replace(".", ",");
}

/** "1,50 kg/día"; a dash when the calf has no previous weighing (AC-07). */
export function dailyGainLabel(gainKg: number | null | undefined): string {
  return gainKg == null ? "—" : `${toComma(gainKg, 2)} kg/día`;
}

export function weightLabel(weightKg: number | null | undefined): string {
  return weightKg == null ? "—" : `${toComma(weightKg, 1)} kg`;
}

/** Parses text typed by the user ("80,5" or "80.5"); null when empty or not a number. */
export function parseWeight(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "") return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** yyyy-mm-dd → dd/mm/aaaa. */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

/** Whole days between admission and `now`; null when the admission is unknown. */
export function daysInRecria(admittedAt: string | null | undefined, now: Date): number | null {
  if (!admittedAt) return null;
  const admitted = new Date(admittedAt);
  return Math.max(0, Math.floor((now.getTime() - admitted.getTime()) / DAY_MS));
}

export interface WeighingContext {
  /** Today as yyyy-mm-dd. */
  today: string;
  /** Date of the last weighing (yyyy-mm-dd) or null when there is none. */
  lastWeighedOn: string | null;
}

/** Mirrors the server rules for a weighing (same messages, R-13). */
export function validateWeighing(draft: WeighingDraft, ctx: WeighingContext): WeighingErrors {
  const errors: WeighingErrors = {};

  const weight = parseWeight(draft.weightKg);
  if (draft.weightKg.trim() === "") {
    errors.weightKg = "El peso es obligatorio.";
  } else if (weight === null || weight <= 0) {
    errors.weightKg = "El peso debe ser mayor a 0.";
  } else if (!/^\d+([.,]\d)?$/.test(draft.weightKg.trim())) {
    errors.weightKg = "El peso admite un decimal como máximo.";
  }

  if (!draft.weighedOn) {
    errors.weighedOn = "La fecha del pesaje es obligatoria.";
  } else if (draft.weighedOn > ctx.today) {
    errors.weighedOn = "La fecha del pesaje no puede ser futura.";
  } else if (ctx.lastWeighedOn && draft.weighedOn <= ctx.lastWeighedOn) {
    errors.weighedOn = `El pesaje debe ser posterior al último (${formatIsoDate(ctx.lastWeighedOn)}).`;
  }

  return errors;
}

/** Local calendar date as yyyy-mm-dd. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
