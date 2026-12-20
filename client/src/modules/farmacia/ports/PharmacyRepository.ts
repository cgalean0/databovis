import type {
  Actor,
  AreaAdjustmentInput,
  AreaConsumptionInput,
  AreaMovement,
  Balance,
  BalanceCountInput,
  Order,
  OrderInput,
  PharmacyState,
  Product,
  ProductInput,
  PurchaseIntake,
  PurchaseIntakeInput,
  QuantityLine,
  ShortageDoc,
  StockAdjustmentInput,
  StockMovement,
} from "../domain/types.ts";

/**
 * Port between the pharmacy UI and its persistence. One async operation per
 * use case, so each maps to a backend endpoint later. The MVP passes the
 * acting user explicitly; an HTTP adapter will take it from the session and
 * may ignore the `actor` argument.
 */
export interface PharmacyRepository {
  getSnapshot(): Promise<PharmacyState>;
  /** Notifies when data changed outside the current call (other tab, server push). */
  subscribe(listener: () => void): () => void;

  createProduct(input: ProductInput & { initialStock?: number }, actor: Actor): Promise<Product>;
  updateProduct(productId: string, input: ProductInput, actor: Actor): Promise<Product>;
  setProductActive(productId: string, active: boolean, actor: Actor): Promise<Product>;

  registerIntake(input: PurchaseIntakeInput, actor: Actor): Promise<PurchaseIntake>;
  adjustStock(input: StockAdjustmentInput, actor: Actor): Promise<StockMovement>;
  createShortageDoc(lines: QuantityLine[], actor: Actor): Promise<ShortageDoc>;

  createOrder(input: OrderInput, actor: Actor): Promise<Order>;
  cancelOrder(orderId: string, actor: Actor): Promise<Order>;
  startPreparation(orderId: string, actor: Actor): Promise<Order>;
  markReady(orderId: string, delivered: QuantityLine[], actor: Actor): Promise<Order>;
  markPickedUp(orderId: string, actor: Actor): Promise<Order>;
  rejectOrder(orderId: string, reason: string, actor: Actor): Promise<Order>;

  registerAreaConsumption(input: AreaConsumptionInput, actor: Actor): Promise<AreaMovement>;
  adjustAreaStock(input: AreaAdjustmentInput, actor: Actor): Promise<AreaMovement>;

  openBalance(actor: Actor): Promise<Balance>;
  saveBalanceCounts(balanceId: string, counts: BalanceCountInput[], actor: Actor): Promise<Balance>;
  closeBalance(balanceId: string, actor: Actor): Promise<Balance>;
  discardBalance(balanceId: string, actor: Actor): Promise<Balance>;
}
