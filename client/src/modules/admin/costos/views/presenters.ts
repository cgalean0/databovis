import { priceAt } from "../domain/rules.ts";
import type { ChangeTarget, ChangeValue, CostChange, CostSettings, DrugPresentation, IsoDate, PriceEntry, PriceSource } from "../domain/types.ts";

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
  if (typeof value === "number") {
    return target?.kind === "cpi" ? value.toLocaleString("es-AR", { maximumFractionDigits: 4 }) : formatMoney(value);
  }
  if (isPresentation(value)) return formatPresentation(value);
  return value.length ? value.join(", ") : "Sin alias";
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
      return `Precio de la dieta ${settings.diets.find((d) => d.dietId === target.dietId)?.name ?? target.dietId}`;
    case "cpi":
      return `IPC de ${target.month}`;
    case "cpiSeries":
      return `Serie de IPC ${target.from} a ${target.to}`;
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
}

export function historyRows(settings: CostSettings): HistoryRow[] {
  return [...settings.changes]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((change) => ({ ...change, what: describeTarget(change.target, settings) }));
}

