import { genericDietId, priceAt } from "../domain/rules.ts";
import { GENERIC_DIET_AS_FED_ID, GENERIC_DIET_ID, type ChangeTarget, type DietBasis, type ChangeValue, type CostChange, type CostSettings, type DrugPresentation, type IsoDate, type IsoMonth, type PriceEntry, type PriceSource } from "../domain/types.ts";

// Pure view models of the cost settings screen (spec 025): formatting and
// rows, kept out of the components so they can be tested with node --test.

const MONEY = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMoney(value: number): string {
  return `$ ${MONEY.format(value)}`;
}

function isPresentation(value: ChangeValue): value is DrugPresentation {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads an amount typed by hand: "1.234,56", "5.000" (thousands) and "559.41"
 * (decimal point). Empty or unreadable text is NaN, which the domain rejects.
 */
export function parseAmount(text: string): number {
  const t = text.trim();
  if (t === "") return Number.NaN;
  if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
  return Number(t);
}

export function formatPresentation(p: DrugPresentation): string {
  return `${p.amount} ${p.unit} a ${formatMoney(p.price)}`;
}

/** AC-04: previous and new values of a change, whatever their kind. A CPI is an index, not money. */
export function formatChangeValue(value: ChangeValue, target?: ChangeTarget): string {
  if (value === null) return "—";
  if (typeof value === "string") return DIET_BASIS_LABEL[value];
  if (typeof value === "number") {
    return target?.kind === "cpi" ? value.toLocaleString("es-AR", { maximumFractionDigits: 4 }) : formatMoney(value);
  }
  if (isPresentation(value)) return formatPresentation(value);
  return value.length ? value.join(", ") : "Sin alias";
}

export const DIET_BASIS_LABEL: Record<DietBasis, string> = { TAL_CUAL: "Tal cual", MS: "Materia seca" };

/** D-13: fixed names for the two generic prices, whatever older saved data called them. */
const GENERIC_DIET_NAME: Record<string, string> = {
  [GENERIC_DIET_AS_FED_ID]: "Genérica, tal cual",
  [GENERIC_DIET_ID]: "Genérica, materia seca",
};

function dietName(settings: CostSettings, dietId: string): string {
  return GENERIC_DIET_NAME[dietId] ?? settings.diets.find((d) => d.dietId === dietId)?.name ?? dietId;
}

export function describeTarget(target: ChangeTarget, settings: CostSettings): string {
  const drugName = (id: string) => settings.drugs.find((d) => d.id === id)?.name ?? id;
  switch (target.kind) {
    case "milk":
      return "Precio de la leche";
    case "drugPrice":
      return `Precio de ${drugName(target.drugId)}`;
    case "drugAliases":
      return `Alias de ${drugName(target.drugId)}`;
    case "dietPrice":
      return `Precio de la dieta ${dietName(settings, target.dietId)}`;
    case "cpi":
      return `IPC de ${target.month}`;
    case "cpiSeries":
      return `Serie de IPC ${target.from} a ${target.to}`;
    case "dietBasis":
      return "Base de los kg de las dietas";
  }
}

export interface MilkRow {
  validFrom: IsoDate;
  value: number;
  source?: PriceSource;
  /** True for the validity that applies today. */
  current: boolean;
}

export function milkRows(settings: CostSettings, today: IsoDate): MilkRow[] {
  const current = priceAt(settings.milk, today);
  return [...settings.milk]
    .sort((a, b) => b.validFrom.localeCompare(a.validFrom))
    .map((entry) => ({ validFrom: entry.validFrom, value: entry.value, source: entry.source, current: entry === current }));
}

export interface DrugRow {
  id: string;
  name: string;
  aliases: string[];
  current: PriceEntry<DrugPresentation> | null;
  /** Price per ml or per dose, rounded to cents; null without a price. */
  unitPrice: number | null;
  unitLabel: "ml" | "dosis" | null;
}

/** Drugs with the price valid today first, then the ones that use the average (D-03). */
export function drugRows(settings: CostSettings, today: IsoDate): DrugRow[] {
  const rows = settings.drugs.map((drug): DrugRow => {
    const current = priceAt(drug.prices, today);
    const p = current?.value;
    return {
      id: drug.id,
      name: drug.name,
      aliases: drug.aliases,
      current,
      unitPrice: p ? Math.round((p.price / p.amount) * 100) / 100 : null,
      unitLabel: p ? p.unit : null,
    };
  });
  return [...rows.filter((r) => r.current), ...rows.filter((r) => !r.current)];
}

export interface HistoryRow extends CostChange {
  what: string;
  /** The value before the change, or null when there was none (a first value). */
  before: string | null;
  /** The new value, or null when the change has no single value (a whole CPI series). */
  after: string | null;
  /** Whether the change applies from `validFrom`; the diet basis applies to everything. */
  dated: boolean;
}

/** Newest change first; changes made at the same time (the preloaded values) by the newest valid-from date. */
export function historyRows(settings: CostSettings): HistoryRow[] {
  return [...settings.changes]
    .sort((a, b) => b.at.localeCompare(a.at) || b.validFrom.localeCompare(a.validFrom))
    .map((change) => ({
      ...change,
      what: describeTarget(change.target, settings),
      before: change.from === null ? null : formatChangeValue(change.from, change.target),
      after: change.to === null ? null : formatChangeValue(change.to, change.target),
      dated: change.target.kind !== "dietBasis",
    }));
}

/** A recría diet as the server lists it (spec 021). */
export interface ServerDiet {
  id: string;
  name: string;
  kgPerAnimalPerDay: number;
}

export interface DietRow {
  dietId: string;
  name: string;
  /** Null for the generic price, which is not a diet of its own. */
  kgPerAnimalPerDay: number | null;
  current: PriceEntry<number> | null;
  /** Price per kg that applies today: its own, or the generic one (D-04). */
  price: number | null;
  usesGeneric: boolean;
  /** False only for the generic price of the basis not chosen (D-13). */
  inUse: boolean;
}

/**
 * D-04 + D-13: both generic prices first (as fed, then dry matter), the one of
 * the chosen basis in use; then each server diet with its own price or that one.
 */
export function dietRows(settings: CostSettings, serverDiets: readonly ServerDiet[] | null, today: IsoDate): DietRow[] {
  const own = (dietId: string) => priceAt(settings.diets.find((d) => d.dietId === dietId)?.prices ?? [], today);
  const inUseId = genericDietId(settings.dietBasis);
  const rows: DietRow[] = [GENERIC_DIET_AS_FED_ID, GENERIC_DIET_ID].map((dietId) => {
    const current = own(dietId);
    return { dietId, name: dietName(settings, dietId), kgPerAnimalPerDay: null, current, price: current?.value ?? null, usesGeneric: false, inUse: dietId === inUseId };
  });
  const generic = own(inUseId);
  for (const diet of serverDiets ?? []) {
    const current = own(diet.id);
    const price = current?.value ?? generic?.value ?? null;
    rows.push({ dietId: diet.id, name: diet.name, kgPerAnimalPerDay: diet.kgPerAnimalPerDay, current, price, usesGeneric: !current && price !== null, inUse: true });
  }
  return rows;
}

export interface CpiRow {
  month: IsoMonth;
  value: number;
  /** Change against the previous month, in percent with one decimal; null when it is missing. */
  monthlyPct: number | null;
  estimated: boolean;
}

export function cpiRows(settings: CostSettings): CpiRow[] {
  const byMonth = new Map(settings.cpi.map((e) => [e.month, e.value]));
  const previousMonth = (month: IsoMonth) => {
    const [y, m] = month.split("-").map(Number);
    return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  };
  return [...settings.cpi]
    .sort((a, b) => b.month.localeCompare(a.month))
    .map(({ month, value, estimated }) => {
      const prev = byMonth.get(previousMonth(month));
      return { month, value, monthlyPct: prev ? Math.round((value / prev - 1) * 1000) / 10 : null, estimated: estimated === true };
    });
}
