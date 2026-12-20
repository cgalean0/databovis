import type { ProtocoloSanitario, TratamientoRecord, ViaMedicamento } from "../../../app/data/clinicalTypes.ts";

export interface TreatmentDraft {
  medicamento: string;
  dosis: string;
  via: ViaMedicamento;
  frecuencia: string;
  motivo: string;
  observaciones: string;
}

export type TreatmentErrors = Partial<Record<"medicamento" | "dosis" | "frecuencia" | "motivo", string>>;

export function validateTreatment(draft: TreatmentDraft): TreatmentErrors {
  const errors: TreatmentErrors = {};
  if (!draft.medicamento.trim()) errors.medicamento = "Indicá el medicamento.";
  if (!draft.dosis.trim()) errors.dosis = "Indicá la dosis.";
  if (!draft.frecuencia.trim()) errors.frecuencia = "Indicá la frecuencia.";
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
  return {
    id: ctx.newId(),
    area: "RECRIA",
    terneroId: ctx.calfId,
    medicamento: draft.medicamento.trim(),
    dosis: draft.dosis.trim(),
    via: draft.via,
    frecuencia: draft.frecuencia.trim(),
    fechaInicio: ctx.today,
    motivo: draft.motivo.trim(),
    responsable: ctx.responsable,
    ...(draft.observaciones.trim() ? { observaciones: draft.observaciones.trim() } : {}),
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
