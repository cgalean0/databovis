import type { Actor, CostChange, CostSettings, DietBasis, DrugPresentation, IsoDate, IsoMonth, PriceSource } from "../domain/types.ts";

interface ChangeInput {
  validFrom: IsoDate;
  reason: string;
}

/**
 * Port between the cost settings screen and its persistence (spec 025, D-08).
 * One async operation per use case, so each maps to a backend endpoint if the
 * settings move to the server; the screen does not change.
 */
export interface CostSettingsRepository {
  getSnapshot(): Promise<CostSettings>;
  /** Notifies when data changed outside the current call (another tab). */
  subscribe(listener: () => void): () => void;
  /** Problem found while loading (corrupt saved data), or null. */
  loadIssue(): string | null;

  changeMilkPrice(input: ChangeInput & { value: number; source?: PriceSource }, actor: Actor): Promise<CostChange>;
  changeDrugPrice(
    input: ChangeInput & { drugId: string; presentation: DrugPresentation; source?: PriceSource },
    actor: Actor,
  ): Promise<CostChange>;
  setDrugAliases(input: { drugId: string; aliases: readonly string[]; reason: string }, actor: Actor): Promise<CostChange>;
  changeDietPrice(
    input: ChangeInput & { dietId: string; dietName: string; value: number; source?: PriceSource },
    actor: Actor,
  ): Promise<CostChange>;
  setCpi(input: { month: IsoMonth; value: number; reason: string }, actor: Actor): Promise<CostChange>;
  setDietBasis(input: { basis: DietBasis; reason: string }, actor: Actor): Promise<CostChange>;
}
