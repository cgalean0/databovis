import type {
  Actor,
  ChangeTarget,
  ChangeValue,
  CostChange,
  CostSettings,
  CpiEntry,
  DietBasis,
  DrugPresentation,
  IsoDate,
  IsoMonth,
  PriceEntry,
  PriceSource,
} from "./types.ts";
import { DEFAULT_DIET_BASIS, GENERIC_DIET_AS_FED_ID, GENERIC_DIET_ID } from "./types.ts";

// Pure commands of the cost settings (spec 025): (state, input, actor, ctx) ->
// { state, value }. They never mutate the given state, so the repository
// adapter applies and persists the result, as in the pharmacy module (019).

export class CostSettingsError extends Error {
  /** Input field the error belongs to, for inline form errors. */
  readonly field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "CostSettingsError";
    this.field = field;
  }
}

export interface CommandContext {
  /** ISO timestamp of the command. */
  now: string;
  /** Local calendar date of the command; a validity cannot start after it (R-02). */
  today: IsoDate;
  newId: () => string;
}

export interface CommandResult<T> {
  state: CostSettings;
  value: T;
}

export function emptyCostSettings(): CostSettings {
  return { version: 2, milk: [], drugs: [], dietBasis: DEFAULT_DIET_BASIS, diets: [], cpi: [], changes: [] };
}

// ---------------------------------------------------------------- validation

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function requireAdmin(actor: Actor): void {
  if (actor.role !== "ADMIN") {
    throw new CostSettingsError("Solo el administrador puede cambiar los costos.");
  }
}

function requireReason(reason: string): string {
  const trimmed = reason.trim();
  if (trimmed.length < 5 || trimmed.length > 500) {
    throw new CostSettingsError("Indicá el motivo del cambio (entre 5 y 500 caracteres).", "reason");
  }
  return trimmed;
}

function requireValidFrom(validFrom: IsoDate, today: IsoDate): void {
  if (!DATE.test(validFrom)) throw new CostSettingsError("La fecha de vigencia no es válida.", "validFrom");
  if (validFrom > today) throw new CostSettingsError("La vigencia no puede empezar después de hoy.", "validFrom");
}

/** R-01: a finite amount >= 0 with at most two decimals. */
function requirePrice(value: number, field: string): void {
  const cents = value * 100;
  if (!Number.isFinite(value) || value < 0 || Math.abs(cents - Math.round(cents)) > 1e-6) {
    throw new CostSettingsError("Ingresá un importe mayor o igual a 0, con hasta dos decimales.", field);
  }
}

function requirePresentation(p: DrugPresentation): void {
  if (!Number.isFinite(p.amount) || p.amount <= 0) {
    throw new CostSettingsError("Ingresá cuánto contiene la presentación.", "amount");
  }
  if (p.unit !== "ml" && p.unit !== "dosis") throw new CostSettingsError("La unidad debe ser ml o dosis.", "unit");
  requirePrice(p.price, "price");
}

/** Lower case, no accents and no symbols, so "Florfenicol 30%" == "florfenicol 30 %". */
export function normalizeName(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ---------------------------------------------------------------- queries

/** R-04: the most recent validity that starts on `date` or before; null when there is none. */
export function priceAt<T>(entries: readonly PriceEntry<T>[], date: IsoDate): PriceEntry<T> | null {
  let found: PriceEntry<T> | null = null;
  for (const entry of entries) {
    if (entry.validFrom <= date && (!found || entry.validFrom > found.validFrom)) found = entry;
  }
  return found;
}

function cpiOf(cpi: readonly CpiEntry[], month: IsoMonth): number | null {
  return cpi.find((entry) => entry.month === month)?.value ?? null;
}

/**
 * D-12: the CPI of a month; a month after the last one published uses the last
 * index (there is no data yet to adjust). A gap inside the series is null.
 */
function cpiFor(cpi: readonly CpiEntry[], month: IsoMonth): number | null {
  const exact = cpiOf(cpi, month);
  if (exact !== null) return exact;
  const last = cpi.reduce<CpiEntry | null>((max, entry) => (!max || entry.month > max.month ? entry : max), null);
  return last && month > last.month ? last.value : null;
}

export const scaleAmount = (value: number, factor: number): number => value * factor;

/**
 * R-04 + D-12: the price valid on `date`. Before the first validity, the first
 * price is brought back to pesos of that month with the CPI and flagged.
 */
export function resolvePrice<T>(
  entries: readonly PriceEntry<T>[],
  date: IsoDate,
  cpi: readonly CpiEntry[],
  scale: (value: T, factor: number) => T,
): { value: T; cpiApproximated: boolean } | null {
  const valid = priceAt(entries, date);
  if (valid) return { value: valid.value, cpiApproximated: false };
  const first = entries.reduce<PriceEntry<T> | null>((min, e) => (!min || e.validFrom < min.validFrom ? e : min), null);
  if (!first) return null;
  const then = cpiFor(cpi, date.slice(0, 7));
  const reference = cpiFor(cpi, first.validFrom.slice(0, 7));
  if (then === null || reference === null) return null;
  return { value: scale(first.value, then / reference), cpiApproximated: true };
}

/** D-10: an amount of `fromMonth` in pesos of `toMonth`; null when a month has no CPI. */
export function adjustByCpi(amount: number, fromMonth: IsoMonth, toMonth: IsoMonth, cpi: readonly CpiEntry[]): number | null {
  const from = cpiOf(cpi, fromMonth);
  const to = cpiOf(cpi, toMonth);
  return from && to ? (amount * to) / from : null;
}

export type TodayPesos =
  | { value: number; adjusted: true; toMonth: IsoMonth }
  | { value: number; adjusted: false; toMonth: IsoMonth | null; missingMonth: IsoMonth };

/**
 * D-06: an amount spent in `month`, in pesos of the last month with CPI. A
 * missing month is reported and the amount is kept as is: never 1 nor 0.
 */
export function toTodayPesos(amount: number, month: IsoMonth, cpi: readonly CpiEntry[]): TodayPesos {
  const last = cpi.reduce<IsoMonth | null>((max, entry) => (!max || entry.month > max ? entry.month : max), null);
  const value = last ? adjustByCpi(amount, month, last, cpi) : null;
  if (value === null || !last) return { value: amount, adjusted: false, toMonth: last, missingMonth: month };
  return { value, adjusted: true, toMonth: last };
}

// ---------------------------------------------------------------- commands

interface ChangeInput {
  validFrom: IsoDate;
  reason: string;
}

function record(
  state: CostSettings,
  target: ChangeTarget,
  from: ChangeValue,
  to: ChangeValue,
  input: ChangeInput,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<CostChange> {
  const change: CostChange = {
    id: ctx.newId(),
    target,
    from,
    to,
    validFrom: input.validFrom,
    reason: input.reason,
    actor: { id: actor.id, name: actor.name },
    at: ctx.now,
  };
  return { state: { ...state, changes: [...state.changes, change] }, value: change };
}

/** R-03: a validity on an existing date replaces it; otherwise it is added. */
function upsert<T>(entries: readonly PriceEntry<T>[], entry: PriceEntry<T>): { entries: PriceEntry<T>[]; previous: T | null } {
  const previous = priceAt(entries, entry.validFrom)?.value ?? null;
  const rest = entries.filter((e) => e.validFrom !== entry.validFrom);
  const next = [...rest, entry].sort((a, b) => a.validFrom.localeCompare(b.validFrom));
  return { entries: next, previous };
}

function checked(input: ChangeInput, actor: Actor, ctx: CommandContext): ChangeInput {
  requireAdmin(actor);
  const reason = requireReason(input.reason);
  requireValidFrom(input.validFrom, ctx.today);
  return { validFrom: input.validFrom, reason };
}

function entry<T>(validFrom: IsoDate, value: T, source?: PriceSource): PriceEntry<T> {
  return source ? { validFrom, value, source } : { validFrom, value };
}

export function changeMilkPrice(
  state: CostSettings,
  input: ChangeInput & { value: number; source?: PriceSource },
  actor: Actor,
  ctx: CommandContext,
): CommandResult<CostChange> {
  const base = checked(input, actor, ctx);
  requirePrice(input.value, "value");
  const { entries, previous } = upsert(state.milk, entry(base.validFrom, input.value, input.source));
  return record({ ...state, milk: entries }, { kind: "milk" }, previous, input.value, base, actor, ctx);
}

export function changeDrugPrice(
  state: CostSettings,
  input: ChangeInput & { drugId: string; presentation: DrugPresentation; source?: PriceSource },
  actor: Actor,
  ctx: CommandContext,
): CommandResult<CostChange> {
  const base = checked(input, actor, ctx);
  requirePresentation(input.presentation);
  const drug = state.drugs.find((d) => d.id === input.drugId);
  if (!drug) throw new CostSettingsError("El medicamento no existe.", "drugId");
  const { entries, previous } = upsert(drug.prices, entry(base.validFrom, input.presentation, input.source));
  const drugs = state.drugs.map((d) => (d.id === drug.id ? { ...d, prices: entries } : d));
  const target = { kind: "drugPrice", drugId: drug.id } as const;
  return record({ ...state, drugs }, target, previous, input.presentation, base, actor, ctx);
}

/** R-06: replaces the aliases of a drug; an alias cannot belong to another drug. */
export function setDrugAliases(
  state: CostSettings,
  input: { drugId: string; aliases: readonly string[]; reason: string },
  actor: Actor,
  ctx: CommandContext,
): CommandResult<CostChange> {
  const base = checked({ validFrom: ctx.today, reason: input.reason }, actor, ctx);
  const drug = state.drugs.find((d) => d.id === input.drugId);
  if (!drug) throw new CostSettingsError("El medicamento no existe.", "drugId");
  const aliases = [...new Set(input.aliases.map((a) => a.trim()).filter(Boolean))];
  const taken = new Map<string, string>();
  for (const other of state.drugs) {
    if (other.id === drug.id) continue;
    for (const name of [other.name, ...other.aliases]) taken.set(normalizeName(name), other.name);
  }
  for (const alias of aliases) {
    const owner = taken.get(normalizeName(alias));
    if (owner) throw new CostSettingsError(`"${alias}" ya corresponde a ${owner}.`, "aliases");
  }
  const drugs = state.drugs.map((d) => (d.id === drug.id ? { ...d, aliases } : d));
  const target = { kind: "drugAliases", drugId: drug.id } as const;
  return record({ ...state, drugs }, target, drug.aliases, aliases, base, actor, ctx);
}

export function changeDietPrice(
  state: CostSettings,
  input: ChangeInput & { dietId: string; dietName: string; value: number; source?: PriceSource },
  actor: Actor,
  ctx: CommandContext,
): CommandResult<CostChange> {
  const base = checked(input, actor, ctx);
  requirePrice(input.value, "value");
  const current = state.diets.find((d) => d.dietId === input.dietId);
  const { entries, previous } = upsert(current?.prices ?? [], entry(base.validFrom, input.value, input.source));
  const diet = { dietId: input.dietId, name: input.dietName.trim() || current?.name || input.dietId, prices: entries };
  const diets = current
    ? state.diets.map((d) => (d.dietId === input.dietId ? diet : d))
    : [...state.diets, diet];
  return record({ ...state, diets }, { kind: "dietPrice", dietId: input.dietId }, previous, input.value, base, actor, ctx);
}

/** D-13: the generic diet price that matches the basis of the diets. */
export function genericDietId(basis: DietBasis): string {
  return basis === "MS" ? GENERIC_DIET_ID : GENERIC_DIET_AS_FED_ID;
}

/**
 * D-13: chooses whether the kg of the diets are as fed or dry matter. It has
 * no validity date (it says how the kg are loaded, not a price over time), so
 * the history entry is dated today.
 */
export function setDietBasis(
  state: CostSettings,
  input: { basis: DietBasis; reason: string },
  actor: Actor,
  ctx: CommandContext,
): CommandResult<CostChange> {
  requireAdmin(actor);
  const reason = requireReason(input.reason);
  if (input.basis !== "TAL_CUAL" && input.basis !== "MS") throw new CostSettingsError("La base no es válida.", "basis");
  if (input.basis === state.dietBasis) throw new CostSettingsError("Esa ya es la base elegida.", "basis");
  const base = { validFrom: ctx.today, reason };
  return record({ ...state, dietBasis: input.basis }, { kind: "dietBasis" }, state.dietBasis, input.basis, base, actor, ctx);
}

/** R-08: loads or corrects the CPI of one month. */
export function setCpi(
  state: CostSettings,
  input: { month: IsoMonth; value: number; reason: string },
  actor: Actor,
  ctx: CommandContext,
): CommandResult<CostChange> {
  requireAdmin(actor);
  const reason = requireReason(input.reason);
  if (!MONTH.test(input.month)) throw new CostSettingsError("El mes no es válido.", "month");
  if (input.month > ctx.today.slice(0, 7)) throw new CostSettingsError("No se carga el IPC de un mes futuro.", "month");
  if (!Number.isFinite(input.value) || input.value <= 0) {
    throw new CostSettingsError("El índice debe ser mayor que 0.", "value");
  }
  const previous = cpiOf(state.cpi, input.month);
  const cpi = [...state.cpi.filter((e) => e.month !== input.month), { month: input.month, value: input.value }].sort((a, b) =>
    a.month.localeCompare(b.month),
  );
  const target = { kind: "cpi", month: input.month } as const;
  return record({ ...state, cpi }, target, previous, input.value, { validFrom: `${input.month}-01`, reason }, actor, ctx);
}
