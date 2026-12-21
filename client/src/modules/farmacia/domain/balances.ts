import { toSpanishCsv } from "./csv.ts";
import {
  applyDelta,
  findProduct,
  formatNumber,
  INITIAL_STOCK_REASON,
  PharmacyError,
  requireRole,
  type CommandContext,
  type CommandResult,
} from "./rules.ts";
import {
  presentationLabel,
  type Actor,
  type Balance,
  type BalanceCountInput,
  type BalanceLine,
  type BalanceLineSummary,
  type PharmacyState,
  type StockMovement,
} from "./types.ts";

const isCount = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;

export function openBalanceOf(state: PharmacyState): Balance | undefined {
  return state.balances.find((b) => b.status === "ABIERTO");
}

function lastClosed(state: PharmacyState): Balance | undefined {
  return state.balances.filter((b) => b.status === "CERRADO").at(-1);
}

function requireOpen(state: PharmacyState, balanceId: string): Balance {
  const balance = state.balances.find((b) => b.id === balanceId);
  if (!balance) throw new PharmacyError("El balance no existe.");
  if (balance.status !== "ABIERTO") throw new PharmacyError(`El balance ${balance.number} ya no está abierto.`);
  return balance;
}

function replaceBalance(state: PharmacyState, balance: Balance): PharmacyState {
  return { ...state, balances: state.balances.map((b) => (b.id === balance.id ? balance : b)) };
}

/** Starts a balance with a count sheet of every active product. */
export function openBalance(state: PharmacyState, actor: Actor, ctx: CommandContext): CommandResult<Balance> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const open = openBalanceOf(state);
  if (open) {
    throw new PharmacyError(`Ya hay un balance abierto (${open.number}). Cerralo o descartalo antes de iniciar otro.`);
  }
  const counter = state.counters.balance + 1;
  const balance: Balance = {
    id: ctx.newId(),
    number: formatNumber("BAL", counter),
    status: "ABIERTO",
    lines: state.products
      .filter((p) => p.active)
      .sort((a, b) => a.name.localeCompare(b.name, "es"))
      .map((p) => ({ productId: p.id, code: p.code, name: p.name, presentation: presentationLabel(p), counted: null })),
    periodFrom: lastClosed(state)?.closedAt ?? null,
    openedAt: ctx.now,
    openedBy: actor,
  };
  return {
    state: { ...state, balances: [...state.balances, balance], counters: { ...state.counters, balance: counter } },
    value: balance,
  };
}

/** Saves (partial) counts; `counted: null` clears a line. */
/**
 * What a count sheet sends when saving (finding 019-01): only the lines this tab
 * changed since it loaded (`baseline`), each with the value it started from, so
 * a stale line never overwrites what another tab saved.
 */
export function countsToSave(
  lines: readonly BalanceLine[],
  draft: Readonly<Record<string, string>>,
  baseline: Readonly<Record<string, number | null>>,
): BalanceCountInput[] {
  const result: BalanceCountInput[] = [];
  for (const line of lines) {
    const text = (draft[line.productId] ?? "").trim();
    // Same rule as the sheet's input: whole numbers only; anything else is rejected by the save.
    const counted = text === "" ? null : /^-?\d+$/.test(text) ? Number(text) : Number.NaN;
    const previous = baseline[line.productId] ?? null;
    if (counted !== previous) result.push({ productId: line.productId, counted, previous });
  }
  return result;
}

export function saveBalanceCounts(
  state: PharmacyState,
  balanceId: string,
  counts: BalanceCountInput[],
  actor: Actor,
  _ctx: CommandContext,
): CommandResult<Balance> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const balance = requireOpen(state, balanceId);
  const byProduct = new Map<string, number | null>();
  for (const { productId, counted, previous } of counts) {
    const line = balance.lines.find((l) => l.productId === productId);
    if (!line) {
      throw new PharmacyError("El producto no forma parte de este balance.");
    }
    if (previous !== undefined && line.counted !== previous && line.counted !== counted) {
      throw new PharmacyError(
        `Otra pestaña guardó ${line.counted ?? "vacío"} para ${line.name} mientras contabas. Revisá el conteo y, si querés dejar el tuyo, guardá de nuevo.`,
        `count.${productId}`,
      );
    }
    if (counted !== null && !isCount(counted)) {
      throw new PharmacyError("El conteo debe ser un número entero mayor o igual a 0.", `count.${productId}`);
    }
    byProduct.set(productId, counted);
  }
  const updated: Balance = {
    ...balance,
    lines: balance.lines.map((l) => (byProduct.has(l.productId) ? { ...l, counted: byProduct.get(l.productId)! } : l)),
  };
  return { state: replaceBalance(state, updated), value: updated };
}

function summarize(period: StockMovement[], productId: string, system: number, counted: number): BalanceLineSummary {
  let intakes = 0;
  let orders = 0;
  let adjustments = 0;
  for (const m of period) {
    // A new product's initial stock is part of the opening figure, not an adjustment.
    if (m.productId !== productId || (m.type === "AJUSTE" && m.reason === INITIAL_STOCK_REASON)) continue;
    if (m.type === "INGRESO") intakes += m.quantity;
    else if (m.type === "EGRESO_PEDIDO") orders -= m.quantity;
    else adjustments += m.quantity;
  }
  return { opening: system - intakes + orders - adjustments, intakes, orders, adjustments, system, counted, difference: counted - system };
}

/** Sets every product to its count, records the differences and freezes the period summary. */
export function closeBalance(state: PharmacyState, balanceId: string, actor: Actor, ctx: CommandContext): CommandResult<Balance> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const balance = requireOpen(state, balanceId);
  const missing = balance.lines.filter((l) => l.counted === null);
  if (missing.length > 0) {
    const names = missing.map((l) => l.name).join(", ");
    throw new PharmacyError(
      missing.length === 1 ? `Falta contar 1 producto: ${names}.` : `Faltan contar ${missing.length} productos: ${names}.`,
      "counts",
    );
  }

  // The period ends before this balance's own adjustments; the next one starts after them.
  const period = state.movements.slice(lastClosed(state)?.movementCursor ?? 0);
  let next = state;
  const lines = balance.lines.map((line) => {
    const product = findProduct(next, line.productId);
    const counted = line.counted!;
    const summary = summarize(period, product.id, product.stock, counted);
    if (summary.difference !== 0) {
      next = applyDelta(
        next,
        product,
        summary.difference,
        {
          type: "AJUSTE",
          reason: `Balance ${balance.number}`,
          reference: { kind: "BALANCE", id: balance.id, label: balance.number },
          actor,
        },
        ctx,
      ).state;
    }
    return { ...line, summary };
  });

  const closed: Balance = { ...balance, status: "CERRADO", lines, closedAt: ctx.now, closedBy: actor, movementCursor: next.movements.length };
  return { state: replaceBalance(next, closed), value: closed };
}

export function discardBalance(state: PharmacyState, balanceId: string, actor: Actor, _ctx: CommandContext): CommandResult<Balance> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const discarded: Balance = { ...requireOpen(state, balanceId), status: "DESCARTADO" };
  return { state: replaceBalance(state, discarded), value: discarded };
}

const CSV_HEADER = [
  "Código",
  "Producto",
  "Presentación",
  "Stock inicial",
  "Ingresos",
  "Egresos",
  "Ajustes",
  "Stock sistema",
  "Contado",
  "Diferencia",
];

export function balanceToCsv(balance: Balance): string {
  return toSpanishCsv([
    CSV_HEADER,
    ...balance.lines.map((l) => {
      const s = l.summary;
      return [l.code, l.name, l.presentation, s?.opening ?? "", s?.intakes ?? "", s?.orders ?? "", s?.adjustments ?? "", s?.system ?? "", l.counted ?? "", s?.difference ?? ""];
    }),
  ]);
}
