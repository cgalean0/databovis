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

/** Generic price per kg of dry matter, for the recría diets without a price of their own (D-04). */
export const GENERIC_DIET_ID = "GENERICA";
/** The same generic price per kg as fed (D-13). */
export const GENERIC_DIET_AS_FED_ID = "GENERICA_TAL_CUAL";

/** How the kg of the recría diets are loaded: as fed or dry matter (D-13). */
export type DietBasis = "TAL_CUAL" | "MS";
/** As fed: what the mixer loads and the pen receives, the usual record on a mid-size dairy farm. */
export const DEFAULT_DIET_BASIS: DietBasis = "TAL_CUAL";

export interface DietEntry {
  /** Server diet id (spec 021), or GENERIC_DIET_ID. */
  dietId: string;
  name: string;
  /** Price per kg, in the diet basis of the settings (the generic ones carry their own). */
  prices: PriceEntry<number>[];
}

export interface CpiEntry {
  month: IsoMonth;
  value: number;
  /** A month INDEC has not published yet, projected from the expected range (M-02); the official value replaces it. */
  estimated?: true;
}

export type ChangeTarget =
  | { kind: "milk" }
  | { kind: "drugPrice"; drugId: string }
  | { kind: "drugAliases"; drugId: string }
  | { kind: "dietPrice"; dietId: string }
  | { kind: "cpi"; month: IsoMonth }
  | { kind: "cpiSeries"; from: IsoMonth; to: IsoMonth }
  | { kind: "dietBasis" };

export type ChangeValue = number | DrugPresentation | readonly string[] | DietBasis | null;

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
  /** 2 adds `dietBasis` and the generic diet as fed (D-13); version 1 data is migrated on load. */
  version: 2;
  /** Price per liter of milk (D-02). */
  milk: PriceEntry<number>[];
  drugs: DrugEntry[];
  dietBasis: DietBasis;
  diets: DietEntry[];
  cpi: CpiEntry[];
  changes: CostChange[];
}
