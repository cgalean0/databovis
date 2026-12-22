import type { ProtocoloSanitario, TratamientoRecord, ViaMedicamento } from "../../../app/data/clinicalTypes.ts";
import { normalizeFrequency, validateDurationDays, validateFrequency } from "../../../utils/treatmentFrequency.ts";

export interface TreatmentDraft {
  medicamento: string;
  dosis: string;
  via: ViaMedicamento;
  frecuencia: string;
  /** Whole days, as typed in the form. */
  duracionDias: string;
  motivo: string;
  observaciones: string;
}

export type TreatmentErrors = Partial<Record<"medicamento" | "dosis" | "frecuencia" | "duracionDias" | "motivo", string>>;

export function validateTreatment(draft: TreatmentDraft): TreatmentErrors {
  const errors: TreatmentErrors = {};
  if (!draft.medicamento.trim()) errors.medicamento = "Indicá el medicamento.";
  if (!draft.dosis.trim()) errors.dosis = "Indicá la dosis.";
  if (!draft.frecuencia.trim()) errors.frecuencia = "Indicá la frecuencia.";
  else {
    const frequencyError = validateFrequency(draft.frecuencia);
    if (frequencyError) errors.frecuencia = frequencyError;
  }
  const durationError = validateDurationDays(Number(draft.duracionDias.trim() === "" ? Number.NaN : draft.duracionDias));
  if (durationError) errors.duracionDias = durationError;
  if (!draft.motivo.trim()) errors.motivo = "Indicá el motivo del tratamiento.";
  return errors;
}

interface BuildContext {
  calfId: string;
  responsable: string;
  /** yyyy-mm-dd */
  today: string;
  newId: () => string;
}

/** A manual treatment, recorded for the Recría area. */
export function buildTreatment(draft: TreatmentDraft, ctx: BuildContext): TratamientoRecord {
  const frecuencia = normalizeFrequency(draft.frecuencia);
  return {
    id: ctx.newId(),
    area: "RECRIA",
    terneroId: ctx.calfId,
    medicamento: draft.medicamento.trim(),
    dosis: draft.dosis.trim(),
    via: draft.via,
    frecuencia,
    fechaInicio: ctx.today,
    motivo: draft.motivo.trim(),
    responsable: ctx.responsable,
    ...(draft.observaciones.trim() ? { observaciones: draft.observaciones.trim() } : {}),
    // The drug carries its own duration: the server builds the dose schedule from it.
    medicamentos: [
      {
        id: ctx.newId(),
        medicamento: draft.medicamento.trim(),
        dosis: draft.dosis.trim(),
        via: draft.via,
        frecuencia,
        duracionDias: Number(draft.duracionDias),
      },
    ],
  };
}

function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Applying a protocol records one treatment per drug of the protocol, all tagged RECRIA. */
export function buildProtocolTreatments(protocolo: ProtocoloSanitario, ctx: BuildContext): TratamientoRecord[] {
  return protocolo.medicamentos.map((m) => ({
    id: ctx.newId(),
    area: "RECRIA",
    terneroId: ctx.calfId,
    medicamento: m.medicamento,
    dosis: m.dosis,
    via: m.via,
    frecuencia: m.frecuencia,
    fechaInicio: ctx.today,
    ...(m.duracionDias ? { fechaFin: addDays(ctx.today, m.duracionDias) } : {}),
    motivo: protocolo.patologia,
    patologia: protocolo.patologia,
    protocoloId: protocolo.id,
    prioridad: protocolo.prioridadDefault,
    responsable: ctx.responsable,
    ...(m.observaciones ? { observaciones: m.observaciones } : {}),
  }));
}

/** One line of the calf's clinical history, with the area that recorded it. */
export type HistoryEntry = TratamientoRecord & { areaLabel: "Guachera" | "Recría" };

/**
 * Fix: the calf's clinical history in Recría also shows what Guachera treated, so the vet sees
 * the whole story; newest first.
 */
export function clinicalHistory(byArea: { RECRIA: readonly TratamientoRecord[]; GUACHERA: readonly TratamientoRecord[] }): HistoryEntry[] {
  return [
    ...byArea.RECRIA.map((t) => ({ ...t, areaLabel: "Recría" as const })),
    ...byArea.GUACHERA.map((t) => ({ ...t, areaLabel: "Guachera" as const })),
  ].sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio));
}
