// Guachera vet dashboard (feature 027 S2): diseases grouped by symptom, deaths per
// month and successful weanings. Death rates and causes reuse utils/adminMetrics.
// Pure, so it is tested with node --test.
import type { Ternero } from "../../../types/ternero.ts";
import { murioEnGuachera, type RangoPeriodo } from "../../../utils/adminMetrics.ts";

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Keyword → disease. A reason that names the symptom in any way falls in its group. */
const SYMPTOM_GROUPS: readonly { pattern: RegExp; label: string }[] = [
  { pattern: /diarr|enteritis|colitis/, label: "Diarrea" },
  { pattern: /neumon|respirat|\btos\b|bronq|pulmon|moco/, label: "Neumonía / respiratorio" },
  { pattern: /onfal|ombligo|ombligu/, label: "Onfalitis / ombligo" },
  { pattern: /cocci/, label: "Coccidiosis" },
  { pattern: /fiebre|hipertermia/, label: "Fiebre" },
];

/** Preventive treatments are not a disease. */
const PREVENTION = /prevenc|vacun|profila/;

/**
 * The disease a treatment reason is about: "diarrea" and "diarrea leve" are both
 * "Diarrea". An unknown reason is its own disease, ignoring case and accents.
 */
export function symptomGroup(reason: string): string | null {
  const text = normalize(reason);
  if (!text || PREVENTION.test(text)) return null;
  const group = SYMPTOM_GROUPS.find((g) => g.pattern.test(text));
  if (group) return group.label;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface DiseaseRow {
  label: string;
  /** Treatments started for it. */
  cases: number;
  /** Distinct calves treated for it. */
  calves: number;
}

/** Most repeated diseases among the treatments, by cases then by calves. */
export function topDiseases(
  treatments: readonly { calfId: string; pathology: string | null; reason: string }[],
): DiseaseRow[] {
  const groups = new Map<string, { cases: number; calves: Set<string> }>();
  for (const t of treatments) {
    // The protocol's pathology names the disease; the free-text reason only when there is none.
    const label = symptomGroup(t.pathology?.trim() || t.reason);
    if (!label) continue;
    const row = groups.get(label) ?? { cases: 0, calves: new Set<string>() };
    row.cases += 1;
    row.calves.add(t.calfId);
    groups.set(label, row);
  }
  return [...groups.entries()]
    .map(([label, row]) => ({ label, cases: row.cases, calves: row.calves.size }))
    .sort((a, b) => b.cases - a.cases || b.calves - a.calves || a.label.localeCompare(b.label, "es"));
}

const MONTH_LABELS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** Guachera deaths in each month of `year` (not preparto, not recría). */
export function guacheraDeathsByMonth(terneros: readonly Ternero[], year: number): { label: string; deaths: number }[] {
  const counts = new Array<number>(12).fill(0);
  for (const t of terneros) {
    if (!t.fechaMuerte || !murioEnGuachera(t)) continue;
    const date = new Date(t.fechaMuerte);
    if (date.getFullYear() === year) counts[date.getMonth()] += 1;
  }
  return counts.map((deaths, i) => ({ label: MONTH_LABELS[i], deaths }));
}

function inRange(date: string | undefined, range: RangoPeriodo): boolean {
  if (!date) return false;
  const ms = new Date(date).getTime();
  return ms >= range.desde.getTime() && ms < range.hasta.getTime();
}

export interface WeaningSummary {
  /** Calves that left guachera alive in the period. */
  weaned: number;
  diedInGuachera: number;
  /** Weaned over weaned plus died in guachera, one decimal; null when neither happened. */
  successPercent: number | null;
}

/**
 * Successful weaning = the calf left guachera alive. A calf that died later in
 * recría still left guachera, so its recría admission stands in for the exit.
 */
export function weaningSummary(terneros: readonly Ternero[], range: RangoPeriodo): WeaningSummary {
  let weaned = 0;
  let diedInGuachera = 0;
  for (const t of terneros) {
    if (inRange(t.fechaEgreso ?? t.fechaIngresoRecria, range)) weaned += 1;
    else if (murioEnGuachera(t) && inRange(t.fechaMuerte, range)) diedInGuachera += 1;
  }
  const total = weaned + diedInGuachera;
  return { weaned, diedInGuachera, successPercent: total === 0 ? null : Math.round((weaned / total) * 1000) / 10 };
}
