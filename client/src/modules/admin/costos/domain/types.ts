import type { Rol } from "../../../../types/ternero.ts";

// Cost settings of the admin (spec 025): general prices with a "valid from"
// date and a change history. Plain JSON, so the same shape can be stored in
// localStorage now and sent to a backend later.

/** Calendar date `YYYY-MM-DD`. */
export type IsoDate = string;
/** Calendar month `YYYY-MM`. */
export type IsoMonth = string;

export interface Actor {
  id: string;
  name: string;
  role: Rol;
}

/** Where a reference value comes from (D-07, D-10). */
export interface PriceSource {
  label: string;
  url?: string;
  consultedOn: IsoDate;
  note?: string;
  /** Set when an old price was brought to a later month with the CPI (D-10). */
  cpiAdjusted?: { originalPrice: number; originalMonth: IsoMonth; toMonth: IsoMonth };
}

/** One price and the day it starts to apply (D-05). */
export interface PriceEntry<T> {
  validFrom: IsoDate;
  value: T;
  source?: PriceSource;
}

/** A bottle, box or bag: how much it holds and what it costs (R-05). */
export interface DrugPresentation {
  amount: number;
  unit: "ml" | "dosis";
  price: number;
}

export interface DrugEntry {
  id: string;
  name: string;
  /** Other ways the drug is written in treatments, e.g. a brand (R-06). */
  aliases: string[];
  prices: PriceEntry<DrugPresentation>[];
}

/** Generic price used by the recría diets without a price of their own (D-04). */
export const GENERIC_DIET_ID = "GENERICA";

export interface DietEntry {
  /** Server diet id (spec 021), or GENERIC_DIET_ID. */
  dietId: string;
  name: string;
  /** Price per kg. */
  prices: PriceEntry<number>[];
}

export interface CpiEntry {
  month: IsoMonth;
  value: number;
}

export type ChangeTarget =
  | { kind: "milk" }
  | { kind: "drugPrice"; drugId: string }
  | { kind: "drugAliases"; drugId: string }
  | { kind: "dietPrice"; dietId: string }
  | { kind: "cpi"; month: IsoMonth }
  | { kind: "cpiSeries"; from: IsoMonth; to: IsoMonth };

export type ChangeValue = number | DrugPresentation | readonly string[] | null;

/** One entry of the change history (D-07). */
export interface CostChange {
  id: string;
  target: ChangeTarget;
  from: ChangeValue;
  to: ChangeValue;
  validFrom: IsoDate;
  reason: string;
  actor: { id: string; name: string };
  /** ISO timestamp of the change. */
  at: string;
}

export interface CostSettings {
  version: 1;
  /** Price per liter of milk (D-02). */
  milk: PriceEntry<number>[];
  drugs: DrugEntry[];
  diets: DietEntry[];
  cpi: CpiEntry[];
  changes: CostChange[];
}
