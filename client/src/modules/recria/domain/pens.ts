import type { DietChangeDraft, DietChangeErrors, DietDraft, DietErrors } from "./types.ts";

export const PEN_COUNT = 12;
export const KG_ERROR = "Los kg por animal por día deben ser mayores a 0.";
export const READING_ERROR = "La lectura debe ser un número del 1 al 5.";
export const READING_SCORES = [1, 2, 3, 4, 5] as const;

const READING_LABELS: Record<number, string> = {
  1: "Vacío",
  2: "Casi vacío",
  3: "A medias",
  4: "Casi lleno",
  5: "Lleno",
};

/** Total ration of a pen for the day: kg per animal × animals; 0 without diet or animals (R-06). */
export function dailyRationKg(kgPerAnimalPerDay: number | null | undefined, animals: number): number {
  if (kgPerAnimalPerDay == null || animals <= 0) return 0;
  return Math.round(kgPerAnimalPerDay * animals * 1000) / 1000;
}

/** Feed-bunk scale label: 1 = "Vacío" … 5 = "Lleno". */
export function readingLabel(score: number): string {
  return READING_LABELS[score] ?? "—";
}

/** Null when the score is a whole number from 1 to 5, else the server message (R-08). */
export function validateReadingScore(score: number | null): string | null {
  return score !== null && Number.isInteger(score) && score >= 1 && score <= 5 ? null : READING_ERROR;
}

/** Parses text typed by the user ("4,5" or "4.5"); null when empty or not a number. */
export function parseKg(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "") return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** "40 kg", "4,5 kg"; a dash when unknown. */
export function kgLabel(kg: number | null | undefined): string {
  if (kg == null) return "—";
  return `${String(Math.round(kg * 100) / 100).replace(".", ",")} kg`;
}

export function penLabel(penNumber: number | null | undefined): string {
  return penNumber == null ? "Sin corral" : `Corral ${penNumber}`;
}

function kgError(text: string): string | undefined {
  const kg = parseKg(text);
  return kg === null || kg <= 0 ? KG_ERROR : undefined;
}

/** Mirrors the server rules for a new diet (R-05). */
export function validateDiet(draft: DietDraft): DietErrors {
  const errors: DietErrors = {};
  if (draft.name.trim() === "") errors.name = "El nombre de la dieta es obligatorio.";
  const kg = kgError(draft.kgPerAnimalPerDay);
  if (kg) errors.kgPerAnimalPerDay = kg;
  return errors;
}

/** Mirrors the server rules for a diet change; the reason is required only if the pen had a diet (R-07). */
export function validateDietChange(draft: DietChangeDraft, penHadDiet: boolean): DietChangeErrors {
  const errors: DietChangeErrors = {};
  if (!draft.dietId) errors.dietId = "Elegí una dieta.";
  const kg = kgError(draft.kgPerAnimalPerDay);
  if (kg) errors.kgPerAnimalPerDay = kg;
  if (penHadDiet && draft.reason.trim() === "") errors.reason = "Indicá el motivo del cambio.";
  return errors;
}

/** dd/mm/aaaa HH:mm from an ISO instant, in local time. */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Null when a pen was chosen for the admission, else the server message (R-02). */
export function validateAdmissionPen(penId: string): string | null {
  return penId ? null : "Elegí el corral del animal.";
}
