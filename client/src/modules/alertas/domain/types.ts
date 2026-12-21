export type AlertArea = "GUACHERA" | "RECRIA";
export type Symptom =
  | "NO_COME"
  | "DECAIMIENTO"
  | "DIARREA"
  | "RESPIRATORIO"
  | "FIEBRE"
  | "COJERA"
  | "OTRO";
export type AlertStatus = "ABIERTA" | "VISTA" | "CERRADA";

/** `AlertResponse` of `/api/v1/alerts`. */
export interface Alert {
  id: string;
  area: AlertArea;
  calfId: string;
  caravana: string | null;
  senasaId: string;
  symptoms: Symptom[];
  note: string | null;
  status: AlertStatus;
  reportedBy: string;
  reportedAt: string;
  seenBy: string | null;
  seenAt: string | null;
  closedBy: string | null;
  closedAt: string | null;
  closingNote: string | null;
}

/** A calf offered in the "Avisar ternero enfermo" picker. */
export interface AlertCalf {
  id: string;
  senasaId: string;
  caravana: string | null;
  /** "M" or "H"; the peón confirms it when looking the calf up (spec 023 S7). */
  sex: string | null;
}

export interface AlertDraft {
  calfId: string;
  symptoms: Symptom[];
  note: string;
}

export type AlertField = "calfId" | "symptoms" | "note";
export type AlertErrors = Partial<Record<AlertField, string>>;
