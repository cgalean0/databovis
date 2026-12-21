import { normalizeName, resolvePrice } from "./rules.ts";
import type { CpiEntry, DrugEntry, DrugPresentation, IsoDate } from "./types.ts";

// Health cost of the doses already applied to a calf (spec 025, D-03, D-11).
// Treatments keep the drug and the dose as free text, so the text is matched
// to a priced drug and the dose is read before multiplying by the price.

export interface AppliedDose {
  /** Drug as written in the treatment. */
  drug: string;
  /** Dose as written, e.g. "3 ml" or "2 ml / 15 kg". */
  dose: string;
  givenOn: IsoDate;
  /** Last known weight of the calf; null when it was never weighed. */
  weightKg: number | null;
  /** Age of the calf the day of the dose, for the reference weight. */
  ageDays: number;
}

export type UnpricedReason = "unknown-drug" | "no-price" | "unreadable-dose" | "unit-mismatch";

export type DoseCost =
  | { kind: "priced"; amount: number; estimated: boolean; cpiApproximated: boolean }
  | { kind: "unpriced"; reason: UnpricedReason };

export interface ParsedDose {
  amount: number;
  unit: "ml" | "dosis";
  /** "2 ml / 15 kg" -> 15; null for a fixed dose. */
  perKg: number | null;
}

const DOSE = /^(\d+(?:[.,]\d+)?)\s*(ml|cc|dosis|ds)\s*(?:\/\s*(\d+(?:[.,]\d+)?)\s*kg)?$/i;

function toNumber(text: string): number {
  return Number(text.replace(",", "."));
}

function cents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/** Reads the two formats in use; anything else returns null instead of guessing. */
export function parseDose(text: string): ParsedDose | null {
  const match = DOSE.exec(text.trim());
  if (!match) return null;
  const amount = toNumber(match[1]);
  const perKg = match[3] ? toNumber(match[3]) : null;
  if (!(amount > 0) || (perKg !== null && !(perKg > 0))) return null;
  const unit = match[2].toLowerCase();
  return { amount, unit: unit === "ml" || unit === "cc" ? "ml" : "dosis", perKg };
}

/** D-03: by name or alias, ignoring case, accents and symbols. */
export function findDrug(drugs: readonly DrugEntry[], text: string): DrugEntry | null {
  const key = normalizeName(text);
  if (!key) return null;
  return drugs.find((d) => [d.name, ...d.aliases].some((name) => normalizeName(name) === key)) ?? null;
}

const BIRTH_KG = 38.4;
const DAY_80_KG = 107;
const REFERENCE_DAYS = 80;

/** D-11: straight line from 38.4 kg at birth to 107 kg at 80 days; later ages are an estimate. */
export function referenceWeightKg(ageDays: number): { kg: number; estimated: boolean } {
  const days = Math.max(0, ageDays);
  const kg = BIRTH_KG + ((DAY_80_KG - BIRTH_KG) * Math.min(days, REFERENCE_DAYS)) / REFERENCE_DAYS;
  return { kg: Math.round(kg * 10) / 10, estimated: days > REFERENCE_DAYS };
}

const scalePresentation = (p: DrugPresentation, factor: number): DrugPresentation => ({ ...p, price: p.price * factor });

/** Cost of one applied dose with the price of the day it was given (R-04, D-12). */
export function doseCost(drugs: readonly DrugEntry[], dose: AppliedDose, cpi: readonly CpiEntry[] = []): DoseCost {
  const drug = findDrug(drugs, dose.drug);
  if (!drug) return { kind: "unpriced", reason: "unknown-drug" };
  const resolved = resolvePrice(drug.prices, dose.givenOn, cpi, scalePresentation);
  if (!resolved) return { kind: "unpriced", reason: "no-price" };
  const price = resolved.value;
  const parsed = parseDose(dose.dose);
  if (!parsed) return { kind: "unpriced", reason: "unreadable-dose" };
  if (parsed.unit !== price.unit) return { kind: "unpriced", reason: "unit-mismatch" };

  let units = parsed.amount;
  let estimated = false;
  if (parsed.perKg !== null) {
    const reference = dose.weightKg && dose.weightKg > 0 ? null : referenceWeightKg(dose.ageDays);
    const weight = reference ? reference.kg : (dose.weightKg as number);
    estimated = reference?.estimated ?? false;
    units = (parsed.amount * weight) / parsed.perKg;
  }
  const amount = cents((units * price.price) / price.amount);
  return { kind: "priced", amount, estimated, cpiApproximated: resolved.cpiApproximated };
}

export type ValuedDose = DoseCost | { kind: "estimated"; amount: number; reason: UnpricedReason };

export interface DosesValue {
  /** Null when some dose could not be valued and there is no average to fall back on (never $0). */
  total: number | null;
  priced: number;
  estimated: number;
  items: ValuedDose[];
}

/** D-03: doses without a price take the average of the priced ones and are flagged. */
export function valueDoses(drugs: readonly DrugEntry[], doses: readonly AppliedDose[], cpi: readonly CpiEntry[] = []): DosesValue {
  const costs = doses.map((dose) => doseCost(drugs, dose, cpi));
  const priced = costs.filter((c): c is Extract<DoseCost, { kind: "priced" }> => c.kind === "priced");
  const average = priced.length ? priced.reduce((sum, c) => sum + c.amount, 0) / priced.length : null;
  const unpricedCount = costs.length - priced.length;
  if (unpricedCount > 0 && average === null) {
    return { total: null, priced: 0, estimated: 0, items: costs };
  }
  const items: ValuedDose[] = costs.map((c) =>
    c.kind === "priced" ? c : { kind: "estimated", amount: cents(average as number), reason: c.reason },
  );
  const total = cents(items.reduce((sum, item) => sum + ("amount" in item ? item.amount : 0), 0));
  const estimated = items.filter((i) => i.kind === "estimated" || (i.kind === "priced" && i.estimated)).length;
  return { total, priced: priced.length, estimated, items };
}
