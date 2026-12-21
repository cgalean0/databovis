import { animalNumber, formatAnimalId } from "../../../utils/ids.ts";

/** Only guachera and recría keep the daily treatments to-do (preparto does not use it). */
export type TodayArea = "GUACHERA" | "RECRIA";

/** One dose due today, as returned by GET /api/v1/treatments/today. */
export interface TodayDose {
  doseId: string;
  treatmentId: string;
  calfId: string;
  caravana: string | null;
  senasaId: string;
  pathology: string | null;
  reason: string;
  drug: string;
  dose: string;
  route: string;
  number: number;
  total: number;
  dueAt: string;
  overdue: boolean;
}

export interface CalfDoses {
  calfId: string;
  label: string;
  doses: TodayDose[];
}

export function doseLabel(number: number, total: number): string {
  return total <= 1 ? "Dosis única" : `${number}ª dosis de ${total}`;
}

function calfLabel(item: Pick<TodayDose, "caravana" | "senasaId">): string {
  return `Ternero ${formatAnimalId(item.caravana || item.senasaId)}`;
}

export function itemTitle(item: TodayDose): string {
  return `${calfLabel(item)} · ${doseLabel(item.number, item.total)}`;
}

export function itemSubtitle(item: TodayDose): string {
  return [item.pathology || item.reason, `${item.drug} ${item.dose}`.trim(), item.route].join(" · ");
}

/** Items the dashboard card shows at once; the rest scroll inside it (feature 026 S4). */
export const PREVIEW_VISIBLE = 2;

/** A dashboard card line: big animal number, the dose, the rest as in the list (feature 026 S4). */
export function previewItem(item: TodayDose): { number: string; dose: string; detail: string } {
  return {
    number: animalNumber(item),
    dose: doseLabel(item.number, item.total),
    detail: itemSubtitle(item),
  };
}

/** Doses of the given calves only; no filter keeps them all (feature 026 S1: a distribution zone). */
export function onlyCalves(items: TodayDose[], calfIds: readonly string[] | undefined): TodayDose[] {
  if (!calfIds) return items;
  const wanted = new Set(calfIds);
  return items.filter((d) => wanted.has(d.calfId));
}

export function countToday(items: TodayDose[]): { pending: number; overdue: number } {
  return { pending: items.length, overdue: items.filter((d) => d.overdue).length };
}

/** Overdue first, then by due time. Returns a new array. */
export function sortToday(items: TodayDose[]): TodayDose[] {
  return [...items].sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
  });
}

/** Groups by calf; calves and doses keep the sorted order. */
export function groupByCalf(items: TodayDose[]): CalfDoses[] {
  const groups = new Map<string, CalfDoses>();
  for (const item of sortToday(items)) {
    const group = groups.get(item.calfId);
    if (group) group.doses.push(item);
    else groups.set(item.calfId, { calfId: item.calfId, label: calfLabel(item), doses: [item] });
  }
  return [...groups.values()];
}

export function formatDueTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}
