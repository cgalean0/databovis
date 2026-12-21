import type { CalfStatus } from "../../../../api/calves.ts";
import { formatAnimalId } from "../../../../utils/ids.ts";
import { formatMoney } from "../../costos/views/presenters.ts";
import type { AnimalRecord } from "../data/costRecords.ts";
import type { AnimalCost, IncompleteReason } from "../domain/animalCost.ts";
import type { Stage } from "../domain/timeline.ts";

// Pure view models of the Por animal tab (spec 026, AC-01), tested with node --test.

export type SexFilter = "TODOS" | "H" | "M";

export const STATUS_LABEL: Record<CalfStatus, string> = {
  EN_PREPARTO: "Preparto",
  EN_GUACHERA: "Guachera",
  EGRESADO_TRANSICION: "Transición",
  EN_RECRIA: "Recría",
  EGRESADO_RECRIA: "Egresado de Recría",
  MUERTO: "Muerto",
};

const REASON_LABEL: Record<IncompleteReason, string> = {
  "milk-price": "Falta el precio de la leche",
  dose: "Dosis sin precio y sin promedio",
  "diet-unknown": "Días de Recría sin corral o sin dieta",
  "diet-price": "Falta el precio de la dieta",
};

export interface AnimalRow {
  id: string;
  label: string;
  sex: "H" | "M";
  status: string;
  /** undefined: the animal did not reach the stage; null: incomplete. */
  preparto: number | null | undefined;
  guachera: number | null | undefined;
  recria: number | null | undefined;
  total: number | null;
  adjusted: number | null;
  notes: string[];
}

/** "Incompleto" for a missing amount (D-07), a dash for a stage not reached. */
export function formatAmount(value: number | null | undefined): string {
  if (value === undefined) return "—";
  return value === null ? "Incompleto" : formatMoney(value);
}

const MONTH = new Intl.DateTimeFormat("es-AR", { month: "short", year: "numeric", timeZone: "UTC" });
/** "2026-11" → "nov 2026". */
export const formatMonth = (month: string) => MONTH.format(new Date(`${month}-01T00:00:00Z`)).replace(".", "");

export function describeNotes(cost: AnimalCost): string[] {
  const notes = cost.notes.incomplete.map((r) => REASON_LABEL[r]);
  if (cost.notes.estimatedDoses > 0) notes.push(`${cost.notes.estimatedDoses} dosis con precio estimado`);
  if (cost.notes.cpiApproximated) notes.push("Precios llevados por IPC");
  if (cost.adjusted.missingMonths.length) notes.push(`Sin IPC: ${cost.adjusted.missingMonths.map(formatMonth).join(", ")}`);
  return notes;
}

const stageTotal = (cost: AnimalCost | null, stage: Stage) =>
  cost ? (cost.stages.find((s) => s.stage === stage)?.total) : null;

/** Most expensive first; incomplete totals last. */
export function animalRows(records: readonly AnimalRecord[], costs: ReadonlyMap<string, AnimalCost | null>, sex: SexFilter): AnimalRow[] {
  return records
    .filter((r) => sex === "TODOS" || r.input.sex === sex)
    .map((r) => {
      const cost = costs.get(r.id) ?? null;
      return {
        id: r.id,
        label: formatAnimalId(r.caravana ?? r.senasaId),
        sex: r.input.sex,
        status: STATUS_LABEL[r.status],
        preparto: stageTotal(cost, "PREPARTO"),
        guachera: stageTotal(cost, "GUACHERA"),
        recria: stageTotal(cost, "RECRIA"),
        total: cost?.total ?? null,
        adjusted: cost?.adjusted.value ?? null,
        notes: cost ? describeNotes(cost) : ["Fechas incompletas o fuera de orden"],
      };
    })
    .sort((a, b) => (b.total ?? -Infinity) - (a.total ?? -Infinity));
}
