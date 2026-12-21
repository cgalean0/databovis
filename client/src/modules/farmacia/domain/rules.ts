import {
  AREA_LABELS,
  AREAS,
  ORDER_STATUS_LABELS,
  presentationLabel,
  type Actor,
  type Area,
  type AreaAdjustmentInput,
  type AreaConsumptionInput,
  type AreaMovement,
  type Order,
  type OrderInput,
  type OrderStatus,
  type PharmacyState,
  type Product,
  type ProductInput,
  type PurchaseIntake,
  type PurchaseIntakeInput,
  type QuantityLine,
  type StockAdjustmentInput,
  type StockMovement,
} from "./types.ts";

// Pure pharmacy commands: (state, input, actor, ctx) -> { state, value }.
// They never mutate the given state, so a repository adapter can apply them
// and persist the result, and a backend can later enforce the same rules.

export class PharmacyError extends Error {
  /** Input field the error belongs to, when it comes from one (for inline form errors). */
  readonly field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "PharmacyError";
    this.field = field;
  }
}

export interface CommandContext {
  /** ISO timestamp of the command. */
  now: string;
  newId: () => string;
}

export interface CommandResult<T> {
  state: PharmacyState;
  value: T;
}

export function emptyPharmacyState(): PharmacyState {
  return {
    products: [],
    movements: [],
    intakes: [],
    orders: [],
    shortageDocs: [],
    areaStock: [],
    areaMovements: [],
    balances: [],
    counters: { product: 0, order: 0, shortageDoc: 0, balance: 0 },
  };
}

// ---------------------------------------------------------------- helpers

export function formatNumber(prefix: string, n: number): string {
  return `${prefix}-${String(n).padStart(4, "0")}`;
}

export function requireRole(actor: Actor, role: "ENCARGADO_FARMACIA" | "VETERINARIO"): void {
  if (actor.role !== role) {
    throw new PharmacyError(
      role === "ENCARGADO_FARMACIA"
        ? "Solo el encargado de farmacia puede realizar esta acción."
        : "Solo un veterinario puede realizar esta acción.",
    );
  }
}

const isInt = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);

function requireText(value: string | undefined, message: string, field: string): string {
  const text = (value ?? "").trim();
  if (!text) throw new PharmacyError(message, field);
  return text;
}

export function findProduct(state: PharmacyState, productId: string): Product {
  const product = state.products.find((p) => p.id === productId);
  if (!product) throw new PharmacyError("El producto no existe.");
  return product;
}

function requireActive(product: Product): void {
  if (!product.active) throw new PharmacyError(`El producto ${product.name} está inactivo.`);
}

/** Validates lines (non-empty, positive integers) and merges repeated products. */
export function normalizeLines(lines: QuantityLine[]): QuantityLine[] {
  if (lines.length === 0) throw new PharmacyError("Agregá al menos un producto.", "items");
  const merged = new Map<string, number>();
  for (const line of lines) {
    if (!isInt(line.quantity) || line.quantity <= 0) {
      throw new PharmacyError("Las cantidades deben ser números enteros mayores a 0.", "items");
    }
    merged.set(line.productId, (merged.get(line.productId) ?? 0) + line.quantity);
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}

function normalizeProductInput(input: ProductInput): ProductInput {
  const name = input.name.trim();
  if (name.length < 3 || name.length > 100) {
    throw new PharmacyError("El nombre debe tener entre 3 y 100 caracteres.", "name");
  }
  if (!isInt(input.minStock) || input.minStock < 0) {
    throw new PharmacyError("El stock mínimo debe ser un número entero mayor o igual a 0.", "minStock");
  }
  return {
    name,
    activeIngredient: input.activeIngredient.trim(),
    presentationType: input.presentationType,
    presentationContent: input.presentationContent.trim(),
    laboratory: input.laboratory.trim(),
    category: input.category,
    minStock: input.minStock,
  };
}

function replaceProduct(state: PharmacyState, product: Product): PharmacyState {
  return { ...state, products: state.products.map((p) => (p.id === product.id ? product : p)) };
}

function replaceOrder(state: PharmacyState, order: Order): PharmacyState {
  return { ...state, orders: state.orders.map((o) => (o.id === order.id ? order : o)) };
}

/** Applies a signed delta to a product and returns the movement that records it. */
/** Reason of the adjustment that loads a new product's stock; balances treat it as opening stock. */
export const INITIAL_STOCK_REASON = "Stock inicial";

export function applyDelta(
  state: PharmacyState,
  product: Product,
  delta: number,
  movement: Omit<StockMovement, "id" | "productId" | "productName" | "quantity" | "stockAfter" | "createdAt">,
  ctx: CommandContext,
): CommandResult<StockMovement> {
  const stockAfter = product.stock + delta;
  if (stockAfter < 0) {
    throw new PharmacyError(`No hay stock suficiente de ${product.name} (disponible: ${product.stock}).`);
  }
  const record: StockMovement = {
    id: ctx.newId(),
    productId: product.id,
    productName: product.name,
    quantity: delta,
    stockAfter,
    createdAt: ctx.now,
    ...movement,
  };
  const next = replaceProduct(state, { ...product, stock: stockAfter, updatedAt: ctx.now });
  return { state: { ...next, movements: [...next.movements, record] }, value: record };
}

// --------------------------------------------------------------- products

export function createProduct(
  state: PharmacyState,
  input: ProductInput & { initialStock?: number },
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Product> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const data = normalizeProductInput(input);
  const initialStock = input.initialStock ?? 0;
  if (!isInt(initialStock) || initialStock < 0) {
    throw new PharmacyError("El stock inicial debe ser un número entero mayor o igual a 0.", "initialStock");
  }
  const counter = state.counters.product + 1;
  const product: Product = {
    ...data,
    id: ctx.newId(),
    code: formatNumber("MED", counter),
    stock: 0,
    active: true,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  let next: PharmacyState = {
    ...state,
    products: [...state.products, product],
    counters: { ...state.counters, product: counter },
  };
  if (initialStock > 0) {
    next = applyDelta(next, product, initialStock, { type: "AJUSTE", reason: INITIAL_STOCK_REASON, actor }, ctx).state;
  }
  return { state: next, value: findProduct(next, product.id) };
}

export function updateProduct(
  state: PharmacyState,
  productId: string,
  input: ProductInput,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Product> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const product = findProduct(state, productId);
  const updated: Product = { ...product, ...normalizeProductInput(input), updatedAt: ctx.now };
  return { state: replaceProduct(state, updated), value: updated };
}

export function setProductActive(
  state: PharmacyState,
  productId: string,
  active: boolean,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Product> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const updated: Product = { ...findProduct(state, productId), active, updatedAt: ctx.now };
  return { state: replaceProduct(state, updated), value: updated };
}

// -------------------------------------------------------- stock movements

export function registerIntake(
  state: PharmacyState,
  input: PurchaseIntakeInput,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<PurchaseIntake> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const supplier = requireText(input.supplier, "El proveedor es obligatorio.", "supplier");
  const documentNumber = requireText(input.documentNumber, "El número de remito o factura es obligatorio.", "documentNumber");
  const receivedAt = requireText(input.receivedAt, "La fecha de recepción es obligatoria.", "receivedAt");
  const items = normalizeLines(input.items);
  for (const line of items) requireActive(findProduct(state, line.productId));

  const intake: PurchaseIntake = {
    id: ctx.newId(),
    supplier,
    documentNumber,
    receivedAt,
    items,
    notes: input.notes?.trim() || undefined,
    actor,
    createdAt: ctx.now,
  };
  let next = state;
  for (const line of items) {
    next = applyDelta(
      next,
      findProduct(next, line.productId),
      line.quantity,
      { type: "INGRESO", reference: { kind: "INTAKE", id: intake.id, label: documentNumber }, actor },
      ctx,
    ).state;
  }
  return { state: { ...next, intakes: [...next.intakes, intake] }, value: intake };
}

export function adjustStock(
  state: PharmacyState,
  input: StockAdjustmentInput,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<StockMovement> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const reason = requireText(input.reason, "El motivo del ajuste es obligatorio.", "reason");
  if (!isInt(input.newStock) || input.newStock < 0) {
    throw new PharmacyError("El stock debe ser un número entero mayor o igual a 0.", "newStock");
  }
  const product = findProduct(state, input.productId);
  const delta = input.newStock - product.stock;
  if (delta === 0) throw new PharmacyError("El stock no cambió. Cargá el stock contado distinto al actual.", "newStock");
  return applyDelta(state, product, delta, { type: "AJUSTE", reason, actor }, ctx);
}

// ----------------------------------------------------------------- orders

const TRANSITIONS: Record<OrderStatus, Partial<Record<OrderStatus, "ENCARGADO_FARMACIA" | "VETERINARIO">>> = {
  PENDIENTE: { EN_PREPARACION: "ENCARGADO_FARMACIA", CANCELADO: "VETERINARIO", RECHAZADO: "ENCARGADO_FARMACIA" },
  EN_PREPARACION: { LISTO_PARA_RETIRAR: "ENCARGADO_FARMACIA", RECHAZADO: "ENCARGADO_FARMACIA" },
  LISTO_PARA_RETIRAR: { RETIRADO: "ENCARGADO_FARMACIA" },
  RETIRADO: {},
  CANCELADO: {},
  RECHAZADO: {},
};

/** Statuses an actor's role may move an order to from its current status. */
export function allowedTransitions(order: Order, actor: Actor): OrderStatus[] {
  return (Object.entries(TRANSITIONS[order.status]) as [OrderStatus, string][])
    .filter(([, role]) => role === actor.role)
    .map(([to]) => to);
}

function findOrder(state: PharmacyState, orderId: string): Order {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) throw new PharmacyError("El pedido no existe.");
  return order;
}

function transition(
  order: Order,
  to: OrderStatus,
  actor: Actor,
  ctx: CommandContext,
  changes: Partial<Order> = {},
  note?: string,
): Order {
  const role = TRANSITIONS[order.status][to];
  if (!role) {
    throw new PharmacyError(
      `No se puede pasar el pedido de ${ORDER_STATUS_LABELS[order.status]} a ${ORDER_STATUS_LABELS[to]}.`,
    );
  }
  requireRole(actor, role);
  return {
    ...order,
    ...changes,
    status: to,
    updatedAt: ctx.now,
    events: [...order.events, { id: ctx.newId(), from: order.status, to, actor, at: ctx.now, ...(note ? { note } : {}) }],
  };
}

export function createOrder(
  state: PharmacyState,
  input: OrderInput,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Order> {
  requireRole(actor, "VETERINARIO");
  if (!(AREAS as readonly string[]).includes(input.area)) {
    throw new PharmacyError("Elegí un área destino válida.", "area");
  }
  const lines = normalizeLines(input.items);
  const items = lines.map((line) => {
    const product = findProduct(state, line.productId);
    requireActive(product);
    return {
      productId: product.id,
      productName: product.name,
      presentation: presentationLabel(product),
      requestedQty: line.quantity,
      deliveredQty: null,
    };
  });
  const counter = state.counters.order + 1;
  const order: Order = {
    id: ctx.newId(),
    number: formatNumber("PED", counter),
    area: input.area,
    status: "PENDIENTE",
    items,
    notes: input.notes?.trim() || undefined,
    requestedBy: actor,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    events: [{ id: ctx.newId(), from: null, to: "PENDIENTE", actor, at: ctx.now }],
  };
  return {
    state: { ...state, orders: [...state.orders, order], counters: { ...state.counters, order: counter } },
    value: order,
  };
}

function simpleTransition(
  state: PharmacyState,
  orderId: string,
  to: OrderStatus,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Order> {
  const order = transition(findOrder(state, orderId), to, actor, ctx);
  return { state: replaceOrder(state, order), value: order };
}

export function cancelOrder(state: PharmacyState, orderId: string, actor: Actor, ctx: CommandContext) {
  return simpleTransition(state, orderId, "CANCELADO", actor, ctx);
}

export function startPreparation(state: PharmacyState, orderId: string, actor: Actor, ctx: CommandContext) {
  return simpleTransition(state, orderId, "EN_PREPARACION", actor, ctx);
}

/** Closes the order and moves what was delivered into the stock of the order's area. */
export function markPickedUp(
  state: PharmacyState,
  orderId: string,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Order> {
  const { state: closed, value: order } = simpleTransition(state, orderId, "RETIRADO", actor, ctx);
  let next = closed;
  for (const item of order.items) {
    if (!item.deliveredQty) continue;
    next = applyAreaDelta(
      next,
      order.area,
      item.productId,
      item.deliveredQty,
      { type: "RECEPCION", reference: { kind: "ORDER", id: order.id, label: order.number }, actor },
      ctx,
    ).state;
  }
  return { state: next, value: order };
}

export function rejectOrder(
  state: PharmacyState,
  orderId: string,
  reason: string,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Order> {
  const order = findOrder(state, orderId);
  const text = requireText(reason, "El motivo del rechazo es obligatorio.", "reason");
  const rejected = transition(order, "RECHAZADO", actor, ctx, { rejectionReason: text }, text);
  return { state: replaceOrder(state, rejected), value: rejected };
}

/**
 * Marks the order ready for pickup with the quantity actually delivered per
 * item (partial delivery allowed) and discounts that quantity from stock.
 * Items missing from `delivered` count as 0.
 */
export function markReady(
  state: PharmacyState,
  orderId: string,
  delivered: QuantityLine[],
  actor: Actor,
  ctx: CommandContext,
): CommandResult<Order> {
  const order = findOrder(state, orderId);
  // Check status and role before validating quantities.
  const transitioned = transition(order, "LISTO_PARA_RETIRAR", actor, ctx);
  const quantities = new Map(delivered.map((line) => [line.productId, line.quantity]));
  const items = order.items.map((item) => {
    const qty = quantities.get(item.productId) ?? 0;
    if (!isInt(qty) || qty < 0 || qty > item.requestedQty) {
      throw new PharmacyError(
        `La cantidad entregada de ${item.productName} debe estar entre 0 y ${item.requestedQty}.`,
        `delivered.${item.productId}`,
      );
    }
    return { ...item, deliveredQty: qty };
  });
  if (items.every((item) => item.deliveredQty === 0)) {
    throw new PharmacyError("No hay nada para entregar. Si no podés entregar el pedido, rechazalo.");
  }
  const ready: Order = { ...transitioned, items };

  let next = state;
  for (const item of items) {
    if (!item.deliveredQty) continue;
    next = applyDelta(
      next,
      findProduct(next, item.productId),
      -item.deliveredQty,
      {
        type: "EGRESO_PEDIDO",
        reference: { kind: "ORDER", id: order.id, label: order.number },
        area: order.area,
        actor,
      },
      ctx,
    ).state;
  }
  return { state: replaceOrder(next, ready), value: ready };
}

// ------------------------------------------------------------- area stock

function requireArea(area: string): asserts area is Area {
  if (!(AREAS as readonly string[]).includes(area)) {
    throw new PharmacyError("Elegí un área destino válida.", "area");
  }
}

export function areaStockOf(state: PharmacyState, area: Area, productId: string): number {
  return state.areaStock.find((e) => e.area === area && e.productId === productId)?.quantity ?? 0;
}

export interface AreaStockRow {
  product: Product;
  quantity: number;
}

/** Products the area holds (quantity > 0), joined with product data and sorted by name. */
export function listAreaStock(state: PharmacyState, area: Area): AreaStockRow[] {
  return state.areaStock
    .filter((e) => e.area === area && e.quantity > 0)
    .flatMap((e) => {
      const product = state.products.find((p) => p.id === e.productId);
      return product ? [{ product, quantity: e.quantity }] : [];
    })
    .sort((a, b) => a.product.name.localeCompare(b.product.name, "es"));
}

function applyAreaDelta(
  state: PharmacyState,
  area: Area,
  productId: string,
  delta: number,
  movement: Pick<AreaMovement, "type" | "actor" | "reason" | "reference">,
  ctx: CommandContext,
): CommandResult<AreaMovement> {
  const product = findProduct(state, productId);
  const current = areaStockOf(state, area, productId);
  const stockAfter = current + delta;
  if (stockAfter < 0) {
    throw new PharmacyError(
      `No hay stock suficiente de ${product.name} en ${AREA_LABELS[area]} (disponible: ${current}).`,
      "quantity",
    );
  }
  const exists = state.areaStock.some((e) => e.area === area && e.productId === productId);
  const areaStock = exists
    ? state.areaStock.map((e) => (e.area === area && e.productId === productId ? { ...e, quantity: stockAfter } : e))
    : [...state.areaStock, { area, productId, quantity: stockAfter }];
  const record: AreaMovement = {
    id: ctx.newId(),
    area,
    productId,
    productName: product.name,
    quantity: delta,
    stockAfter,
    createdAt: ctx.now,
    ...movement,
  };
  return { state: { ...state, areaStock, areaMovements: [...state.areaMovements, record] }, value: record };
}

export function registerAreaConsumption(
  state: PharmacyState,
  input: AreaConsumptionInput,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<AreaMovement> {
  requireRole(actor, "VETERINARIO");
  requireArea(input.area);
  if (!isInt(input.quantity) || input.quantity <= 0) {
    throw new PharmacyError("La cantidad debe ser un número entero mayor a 0.", "quantity");
  }
  const note = input.note?.trim() || undefined;
  return applyAreaDelta(state, input.area, input.productId, -input.quantity, { type: "CONSUMO", reason: note, actor }, ctx);
}

export function adjustAreaStock(
  state: PharmacyState,
  input: AreaAdjustmentInput,
  actor: Actor,
  ctx: CommandContext,
): CommandResult<AreaMovement> {
  requireRole(actor, "VETERINARIO");
  requireArea(input.area);
  const reason = requireText(input.reason, "El motivo del ajuste es obligatorio.", "reason");
  if (!isInt(input.newStock) || input.newStock < 0) {
    throw new PharmacyError("El stock debe ser un número entero mayor o igual a 0.", "newStock");
  }
  const delta = input.newStock - areaStockOf(state, input.area, input.productId);
  if (delta === 0) {
    throw new PharmacyError("El stock no cambió. Cargá el stock contado distinto al actual.", "newStock");
  }
  return applyAreaDelta(state, input.area, input.productId, delta, { type: "AJUSTE", reason, actor }, ctx);
}

// Order destinations without their own area module (spec 020, S7): any area
// panel can still order for them.
const DESTINATIONS_WITHOUT_MODULE: readonly Area[] = ["TAMBO_1", "TAMBO_2", "FEEDLOT"];

/**
 * Areas an area panel can order for (spec 020, R-10): its own area plus the
 * destinations without module. Productive areas order independently, so a
 * panel never orders on behalf of another productive area.
 */
export function orderAreasFor(home: Area): Area[] {
  return [home, ...DESTINATIONS_WITHOUT_MODULE.filter((a) => a !== home)];
}
