// ── Mobile treatment card helpers ──────────────────────────────
// Pure logic lifted out of the mobile Tratamientos screen: flattening
// treatment records into one card per drug, text formatting and counters.
// No React, no DOM; every date goes through mobileClinical's helpers.

import type {
  PrioridadClinica,
  ResultadoTratamiento,
  TratamientoRecord,
  ViaMedicamento,
} from "../app/data/clinicalTypes.ts";
import {
  fmtFechaCorta,
  formatDayMonth,
  isActiveTratamiento,
  parseFecha,
  startOfDay,
} from "./mobileClinical.ts";

export type TratamientoEstado = "activo" | "finalizado";

export interface TreatmentCard {
  key: string;
  recordId: string;
  medicamentoId: string | null;
  medicamento: string;
  dosis: string;
  via: ViaMedicamento;
  frecuencia: string;
  patologia?: string;
  prioridad?: PrioridadClinica;
  motivo: string;
  responsable: string;
  fechaInicio: string;
  fechaFin?: string;
  estado: TratamientoEstado;
  resultado?: ResultadoTratamiento;
}

/**
 * One card per drug of every treatment record, records ordered by newest
 * `fechaInicio` first. Active/finished state is decided once per record
 * (via `isActiveTratamiento`) and inherited by all of its cards.
 * Does not mutate `tratamientos`.
 */
export function flattenTratamientos(
  tratamientos: TratamientoRecord[],
  today: Date = new Date(),
): TreatmentCard[] {
  const sorted = [...tratamientos].sort(
    (a, b) => parseFecha(b.fechaInicio).getTime() - parseFecha(a.fechaInicio).getTime(),
  );

  return sorted.flatMap((record): TreatmentCard[] => {
    const estado: TratamientoEstado = isActiveTratamiento(record, today)
      ? "activo"
      : "finalizado";
    const base = {
      recordId: record.id,
      patologia: record.patologia,
      prioridad: record.prioridad,
      motivo: record.motivo,
      responsable: record.responsable,
      fechaInicio: record.fechaInicio,
      fechaFin: record.fechaFin,
      estado,
      resultado: record.resultado,
    };
    const meds = record.medicamentos ?? [];
    if (meds.length === 0) {
      return [
        {
          key: record.id,
          medicamentoId: null,
          medicamento: record.medicamento,
          dosis: record.dosis,
          via: record.via,
          frecuencia: record.frecuencia,
          ...base,
        },
      ];
    }
    return meds.map((m) => ({
      key: `${record.id}:${m.id}`,
      medicamentoId: m.id,
      medicamento: m.medicamento,
      dosis: m.dosis,
      via: m.via,
      frecuencia: m.frecuencia,
      ...base,
    }));
  });
}

/** Línea de dosis: partes no vacías de `[dosis, via, frecuencia]` unidas con " · ". */
export function formatDoseBar(
  m: Pick<TreatmentCard, "dosis" | "via" | "frecuencia">,
): string {
  return [m.dosis, m.via, m.frecuencia]
    .filter((v) => v && v.trim() !== "")
    .join(" · ");
}

/**
 * `{dd/mm} → {dd/mm/yyyy}`; con `fechaFin` ausente o inválida, `{dd/mm} → —`.
 * Si `fechaInicio` no es una fecha válida devuelve `—`.
 */
export function formatDateRange(fechaInicio: string, fechaFin?: string): string {
  const start = formatDayMonth(fechaInicio);
  if (!start) return "—";
  return `${start} → ${fmtFechaCorta(fechaFin)}`;
}

/**
 * Días calendario inclusivos entre `today` y `fechaFin`: ambos lados a
 * medianoche local y `Math.round` absorbe los días de 23h/25h del DST.
 */
export function daysRemainingInclusive(fechaFin: string, today: Date): number {
  return (
    Math.round(
      (startOfDay(parseFecha(fechaFin)).getTime() - startOfDay(today).getTime()) /
        86_400_000,
    ) + 1
  );
}

/** Singular/plural: `days <= 1` -> "Queda 1 día"; si no, `Quedan N días`. */
export function formatRemainingDays(days: number): string {
  return days <= 1 ? "Queda 1 día" : `Quedan ${days} días`;
}

/**
 * Texto del pill de días restantes de una tarjeta activa. Sin `fechaFin` o
 * con una fecha inválida devuelve "Sin fecha de fin" (nunca `Quedan NaN días`).
 */
export function remainingDaysBadge(fechaFin: string | undefined, today: Date): string {
  if (!fechaFin) return "Sin fecha de fin";
  const d = parseFecha(fechaFin);
  if (Number.isNaN(d.getTime())) return "Sin fecha de fin";
  return formatRemainingDays(daysRemainingInclusive(fechaFin, today));
}
