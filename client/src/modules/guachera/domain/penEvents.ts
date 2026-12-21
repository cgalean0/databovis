import type {
  PrioridadClinica,
  ProtocoloSanitario,
  TratamientoRecord,
  ViaMedicamento,
} from "../../../app/data/clinicalTypes.ts";

/** What "Aplicar evento" offers on a pen; exit and weaning are the same (feature 026 S10). */
export type PenEventKind = "tratamiento" | "atraso" | "egresar";

export const PEN_EVENTS: readonly { kind: PenEventKind; label: string }[] = [
  { kind: "tratamiento", label: "Aplicar tratamiento" },
  { kind: "atraso", label: "Atraso de alimentación" },
  { kind: "egresar", label: "Egresar" },
];

/** A treatment the vet types on the pen, not yet in Clínica. */
export interface TreatmentDraft {
  name: string;
  medicamento: string;
  dosis: string;
  via: ViaMedicamento;
  frecuencia: string;
  duracionDias: number;
}

const DAY_MS = 86_400_000;
/** Same window as the server's exit rule. */
const EXIT_WINDOW_DAYS = 56;

function localDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/**
 * One treatment per selected calf, with every drug of the protocol, shaped like the
 * clinical form's protocol treatment so it goes to the server the same way.
 */
export function penTreatmentRecords(
  protocol: Pick<ProtocoloSanitario, "id" | "patologia" | "prioridadDefault" | "medicamentos">,
  calfIds: readonly string[],
  start: { startIso: string; startDate: string },
  responsable: string,
  newId: () => string,
): TratamientoRecord[] {
  const drugs = protocol.medicamentos;
  const first = drugs[0];
  const days = drugs.reduce((max, m) => Math.max(max, m.duracionDias ?? 0), 0);
  const end = localDate(start.startDate);
  if (end && days > 0) end.setDate(end.getDate() + days);
  return calfIds.map((terneroId) => ({
    id: newId(),
    terneroId,
    medicamento: drugs.map((m) => m.medicamento).join(", "),
    dosis: first?.dosis ?? "",
    via: first?.via ?? "IM",
    frecuencia: first?.frecuencia ?? "",
    fechaInicio: start.startIso,
    ...(end && days > 0 ? { fechaFin: end.toISOString() } : {}),
    motivo: protocol.patologia,
    responsable,
    patologia: protocol.patologia,
    protocoloId: protocol.id,
    prioridad: protocol.prioridadDefault,
    medicamentos: drugs.map((m) => ({ ...m })),
  }));
}

/** A typed treatment is new unless Clínica already has a protocol with that name. */
export function isNewProtocol(name: string, protocolos: readonly Pick<ProtocoloSanitario, "patologia">[]): boolean {
  const key = name.trim().toLocaleLowerCase("es");
  return !protocolos.some((p) => p.patologia.trim().toLocaleLowerCase("es") === key);
}

/** The typed treatment as a protocol, applied now and offered to Clínica afterwards. */
export function protocolFromDraft(draft: TreatmentDraft, newId: () => string, priority: PrioridadClinica = "MEDIA"): ProtocoloSanitario {
  const id = newId();
  return {
    id,
    patologia: draft.name.trim(),
    prioridadDefault: priority,
    medicamentos: [
      {
        id: `${id}-1`,
        medicamento: draft.medicamento.trim(),
        dosis: draft.dosis.trim(),
        via: draft.via,
        frecuencia: draft.frecuencia,
        duracionDias: draft.duracionDias,
      },
    ],
  };
}

/** Selected calves admitted less than 8 weeks ago: exiting them needs the vet's confirmation. */
export function underEightWeeks<T extends { id: string; fechaIngresoGuachera?: string }>(
  calves: readonly T[],
  ids: readonly string[],
  now: Date = new Date(),
): T[] {
  const wanted = new Set(ids);
  return calves.filter((c) => {
    if (!wanted.has(c.id) || !c.fechaIngresoGuachera) return false;
    const admitted = new Date(c.fechaIngresoGuachera).getTime();
    return now.getTime() - admitted < EXIT_WINDOW_DAYS * DAY_MS;
  });
}
