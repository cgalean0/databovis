import type { AlertDraft, AlertErrors, AlertStatus, Symptom } from "./types.ts";

export const MAX_NOTE_LENGTH = 500;

/** Symptom list in contract order (R-02). */
export const SYMPTOMS: ReadonlyArray<{ code: Symptom; label: string }> = [
  { code: "NO_COME", label: "No come" },
  { code: "DECAIMIENTO", label: "Decaimiento" },
  { code: "DIARREA", label: "Diarrea" },
  { code: "RESPIRATORIO", label: "Tos o respiración agitada" },
  { code: "FIEBRE", label: "Fiebre o temblor" },
  { code: "COJERA", label: "Cojera" },
  { code: "OTRO", label: "Otro" },
];

export const STATUS_LABELS: Record<AlertStatus, string> = {
  ABIERTA: "Abierta",
  VISTA: "Vista",
  CERRADA: "Cerrada",
};

/** Symptom labels joined in list order, e.g. "No come, Diarrea". */
export function symptomsLabel(symptoms: readonly Symptom[]): string {
  return SYMPTOMS.filter((s) => symptoms.includes(s.code))
    .map((s) => s.label)
    .join(", ");
}

/** Mirrors the server rules (R-02) and its messages. */
export function validateAlert(draft: AlertDraft): AlertErrors {
  const errors: AlertErrors = {};
  if (!draft.calfId) errors.calfId = "Elegí el ternero.";
  if (draft.symptoms.length === 0) {
    errors.symptoms = "Marcá al menos un síntoma.";
  }
  const note = draft.note.trim();
  if (draft.symptoms.includes("OTRO") && note === "") {
    errors.note = "Contá qué le ves al ternero.";
  } else if (note.length > MAX_NOTE_LENGTH) {
    errors.note = `La observación admite hasta ${MAX_NOTE_LENGTH} caracteres.`;
  }
  return errors;
}

/** The closing note is mandatory (R-05). */
export function validateClosingNote(note: string): string | null {
  return note.trim() === "" ? "Escribí cómo se resolvió la alerta." : null;
}

/** "hace 5 min" style label; future timestamps (clock skew) read as just now. */
export function relativeTime(iso: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 1) return "hace un momento";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} ${days === 1 ? "día" : "días"}`;
}

export type ListView = "loading" | "failed" | "empty" | "list";

/**
 * What an alert list shows (spec 023 S3): the empty state only when the
 * server really answered an empty list; a first load that failed is a failure.
 */
export function listView({ loading, loaded, count }: { loading: boolean; loaded: boolean; count: number }): ListView {
  if (!loaded) return loading ? "loading" : "failed";
  return count === 0 ? "empty" : "list";
}
