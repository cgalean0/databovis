import type { Rol } from "../../../types/ternero.ts";

// Domain types shaped like the future backend DTOs: string ids, ISO dates,
// and the acting user stamped on every auditable record.

export const AREAS = ["GUACHERA", "PREPARTO", "TAMBO_1", "TAMBO_2", "FEEDLOT", "RECRIA"] as const;
export type Area = (typeof AREAS)[number];
export const AREA_LABELS: Record<Area, string> = {
  GUACHERA: "Guachera",
  PREPARTO: "Preparto",
  TAMBO_1: "Tambo 1",
  TAMBO_2: "Tambo 2",
  FEEDLOT: "Feedlot",
  RECRIA: "Recría",
};

export const PRESENTATION_TYPES = ["FRASCO", "CAJA", "AMPOLLA", "BLISTER", "BOLSA", "UNIDAD"] as const;
export type PresentationType = (typeof PRESENTATION_TYPES)[number];
export const PRESENTATION_LABELS: Record<PresentationType, string> = {
  FRASCO: "Frasco",
  CAJA: "Caja",
  AMPOLLA: "Ampolla",
  BLISTER: "Blíster",
  BOLSA: "Bolsa",
  UNIDAD: "Unidad",
};

export const PRODUCT_CATEGORIES = [
  "ANTIBIOTICO",
  "ANTIINFLAMATORIO",
  "ANTIPARASITARIO",
  "VACUNA",
  "VITAMINAS_MINERALES",
  "HORMONAL",
  "OTROS",
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  ANTIBIOTICO: "Antibiótico",
  ANTIINFLAMATORIO: "Antiinflamatorio",
  ANTIPARASITARIO: "Antiparasitario",
  VACUNA: "Vacuna",
  VITAMINAS_MINERALES: "Vitaminas y minerales",
  HORMONAL: "Hormonal",
  OTROS: "Otros",
};

export const ORDER_STATUSES = [
  "PENDIENTE",
  "EN_PREPARACION",
  "LISTO_PARA_RETIRAR",
  "RETIRADO",
  "CANCELADO",
  "RECHAZADO",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO_PARA_RETIRAR: "Listo para retirar",
  RETIRADO: "Retirado",
  CANCELADO: "Cancelado",
  RECHAZADO: "Rechazado",
};

export type MovementType = "INGRESO" | "EGRESO_PEDIDO" | "AJUSTE";
export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  INGRESO: "Ingreso",
  EGRESO_PEDIDO: "Egreso por pedido",
  AJUSTE: "Ajuste",
};

export type AreaMovementType = "RECEPCION" | "CONSUMO" | "AJUSTE";
export const AREA_MOVEMENT_TYPE_LABELS: Record<AreaMovementType, string> = {
  RECEPCION: "Recepción",
  CONSUMO: "Consumo",
  AJUSTE: "Ajuste",
};

export interface Actor {
  id: string;
  name: string;
  role: Rol;
  /** Areas the user is assigned to (spec 020); a vet orders only for these (spec 021 S5). */
  areas: readonly string[];
}

export interface ProductInput {
  name: string;
  activeIngredient: string;
  presentationType: PresentationType;
  presentationContent: string;
  laboratory: string;
  category: ProductCategory;
  minStock: number;
}

export interface Product extends ProductInput {
  id: string;
  code: string;
  stock: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MovementReference {
  kind: "INTAKE" | "ORDER" | "BALANCE";
  id: string;
  label: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: MovementType;
  /** Signed delta applied to the stock. */
  quantity: number;
  stockAfter: number;
  reason?: string;
  reference?: MovementReference;
  area?: Area;
  actor: Actor;
  createdAt: string;
}

export interface QuantityLine {
  productId: string;
  quantity: number;
}

export interface PurchaseIntakeInput {
  supplier: string;
  documentNumber: string;
  /** Reception date, YYYY-MM-DD. */
  receivedAt: string;
  items: QuantityLine[];
  notes?: string;
}

export interface PurchaseIntake extends PurchaseIntakeInput {
  id: string;
  actor: Actor;
  createdAt: string;
}

export interface StockAdjustmentInput {
  productId: string;
  /** Physically counted stock. */
  newStock: number;
  reason: string;
}

export interface OrderInput {
  area: Area;
  items: QuantityLine[];
  notes?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  presentation: string;
  requestedQty: number;
  /** Set when the pharmacy marks the order ready; null before. */
  deliveredQty: number | null;
}

export interface OrderEvent {
  id: string;
  from: OrderStatus | null;
  to: OrderStatus;
  actor: Actor;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  number: string;
  area: Area;
  status: OrderStatus;
  items: OrderItem[];
  notes?: string;
  requestedBy: Actor;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
}

export interface ShortageDocItem {
  productId: string;
  code: string;
  name: string;
  activeIngredient: string;
  presentation: string;
  laboratory: string;
  category: string;
  stock: number;
  minStock: number;
  quantity: number;
}

export interface ShortageDoc {
  id: string;
  number: string;
  items: ShortageDocItem[];
  actor: Actor;
  createdAt: string;
}

export interface AreaStockEntry {
  area: Area;
  productId: string;
  quantity: number;
}

export interface AreaMovement {
  id: string;
  area: Area;
  productId: string;
  productName: string;
  type: AreaMovementType;
  /** Signed delta applied to the area stock. */
  quantity: number;
  stockAfter: number;
  /** Consumption note or adjustment reason. */
  reason?: string;
  reference?: MovementReference;
  actor: Actor;
  createdAt: string;
}

export interface AreaConsumptionInput {
  area: Area;
  productId: string;
  quantity: number;
  note?: string;
}

export interface AreaAdjustmentInput {
  area: Area;
  productId: string;
  /** Physically counted stock in the area. */
  newStock: number;
  reason: string;
}

export type BalanceStatus = "ABIERTO" | "CERRADO" | "DESCARTADO";
export const BALANCE_STATUS_LABELS: Record<BalanceStatus, string> = {
  ABIERTO: "Abierto",
  CERRADO: "Cerrado",
  DESCARTADO: "Descartado",
};

/** Period figures of one product, frozen when the balance closes. */
export interface BalanceLineSummary {
  opening: number;
  intakes: number;
  /** Units that left through orders (positive). */
  orders: number;
  /** Net of other adjustments in the period (signed). */
  adjustments: number;
  /** System stock right before closing. */
  system: number;
  counted: number;
  /** counted − system. */
  difference: number;
}

export interface BalanceLine {
  productId: string;
  code: string;
  name: string;
  presentation: string;
  counted: number | null;
  summary?: BalanceLineSummary;
}

export interface Balance {
  id: string;
  number: string;
  status: BalanceStatus;
  lines: BalanceLine[];
  /** Close of the previous balance; null for the first one. */
  periodFrom: string | null;
  openedAt: string;
  openedBy: Actor;
  closedAt?: string;
  closedBy?: Actor;
  /** Length of the movement log right after this balance's own adjustments: where the next period starts. */
  movementCursor?: number;
}

export interface BalanceCountInput {
  productId: string;
  counted: number | null;
  /**
   * The count this tab saw when the sheet loaded (finding 019-01). When given and
   * another tab saved something else meanwhile, the save is refused instead of
   * overwriting it.
   */
  previous?: number | null;
}

export interface PharmacyCounters {
  product: number;
  order: number;
  shortageDoc: number;
  balance: number;
}

export interface PharmacyState {
  products: Product[];
  movements: StockMovement[];
  intakes: PurchaseIntake[];
  orders: Order[];
  shortageDocs: ShortageDoc[];
  /** Stock each area holds, received from picked-up orders. */
  areaStock: AreaStockEntry[];
  areaMovements: AreaMovement[];
  balances: Balance[];
  counters: PharmacyCounters;
}

export function presentationLabel(product: Pick<Product, "presentationType" | "presentationContent">): string {
  const base = PRESENTATION_LABELS[product.presentationType];
  const content = product.presentationContent.trim();
  return content ? `${base} ${content}` : base;
}
