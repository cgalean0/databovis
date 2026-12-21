import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adjustStock,
  cancelOrder,
  createOrder,
  createProduct,
  emptyPharmacyState,
  markPickedUp,
  markReady,
  PharmacyError,
  registerIntake,
  rejectOrder,
  setProductActive,
  startPreparation,
  updateProduct,
  type CommandContext,
} from "./rules.ts";
import type { Actor, PharmacyState, ProductInput } from "./types.ts";

const PHARMACIST: Actor = { id: "U-FARM", name: "Laura Farmacia", role: "ENCARGADO_FARMACIA", areas: ["FARMACIA"] };
const VET: Actor = { id: "U-VET", name: "Dr. Vet", role: "VETERINARIO", areas: ["GUACHERA", "PREPARTO", "RECRIA", "TAMBO_1", "TAMBO_2", "FEEDLOT"] };
const PARTERO: Actor = { id: "U-PART", name: "Juan Partero", role: "PARTERO", areas: ["PREPARTO"] };

function ctx(): CommandContext {
  let seq = 0;
  return { now: "2026-12-20T10:00:00.000Z", newId: () => `id-${++seq}` };
}

const BASE_INPUT: ProductInput = {
  name: "Florfenicol 30%",
  activeIngredient: "Florfenicol",
  presentationType: "FRASCO",
  presentationContent: "100 ml",
  laboratory: "Biogénesis Bagó",
  category: "ANTIBIOTICO",
  minStock: 5,
};

function withProduct(initialStock = 10, input: Partial<ProductInput> = {}) {
  const c = ctx();
  const { state, value } = createProduct(
    emptyPharmacyState(),
    { ...BASE_INPUT, ...input, initialStock },
    PHARMACIST,
    c,
  );
  return { state, product: value, c };
}

function stockOf(state: PharmacyState, productId: string): number {
  const product = state.products.find((p) => p.id === productId);
  assert.ok(product);
  return product.stock;
}

describe("products", () => {
  it("creates a product with an auto code and an initial-stock adjustment", () => {
    const { state, product } = withProduct(10);
    assert.equal(product.code, "MED-0001");
    assert.equal(product.stock, 10);
    assert.equal(product.active, true);
    assert.equal(state.movements.length, 1);
    const [movement] = state.movements;
    assert.equal(movement.type, "AJUSTE");
    assert.equal(movement.quantity, 10);
    assert.equal(movement.stockAfter, 10);
    assert.equal(movement.reason, "Stock inicial");
    assert.deepEqual(movement.actor, PHARMACIST);
  });

  it("creates no movement when the initial stock is zero and numbers codes sequentially", () => {
    const c = ctx();
    const first = createProduct(emptyPharmacyState(), { ...BASE_INPUT, initialStock: 0 }, PHARMACIST, c);
    const second = createProduct(first.state, { ...BASE_INPUT, name: "Flunixin" }, PHARMACIST, c);
    assert.equal(first.state.movements.length, 0);
    assert.equal(second.value.code, "MED-0002");
  });

  it("rejects invalid product input", () => {
    const c = ctx();
    assert.throws(
      () => createProduct(emptyPharmacyState(), { ...BASE_INPUT, name: "Fl" }, PHARMACIST, c),
      { name: "PharmacyError", message: "El nombre debe tener entre 3 y 100 caracteres.", field: "name" },
    );
    assert.throws(
      () => createProduct(emptyPharmacyState(), { ...BASE_INPUT, minStock: 1.5 }, PHARMACIST, c),
      { message: "El stock mínimo debe ser un número entero mayor o igual a 0." },
    );
    assert.throws(
      () => createProduct(emptyPharmacyState(), { ...BASE_INPUT, initialStock: -1 }, PHARMACIST, c),
      { message: "El stock inicial debe ser un número entero mayor o igual a 0." },
    );
  });

  it("only lets the pharmacy manager manage products", () => {
    assert.throws(
      () => createProduct(emptyPharmacyState(), BASE_INPUT, VET, ctx()),
      { message: "Solo el encargado de farmacia puede realizar esta acción." },
    );
  });

  it("updates product data without touching the stock", () => {
    const { state, product, c } = withProduct(10);
    const { value } = updateProduct(state, product.id, { ...BASE_INPUT, minStock: 8, name: "Florfenicol" }, PHARMACIST, c);
    assert.equal(value.name, "Florfenicol");
    assert.equal(value.minStock, 8);
    assert.equal(value.stock, 10);
    assert.equal(value.code, "MED-0001");
  });

  it("deactivates a product instead of deleting it", () => {
    const { state, product, c } = withProduct(10);
    const { state: next, value } = setProductActive(state, product.id, false, PHARMACIST, c);
    assert.equal(value.active, false);
    assert.equal(next.products.length, 1);
  });
});

describe("stock movements", () => {
  it("registers a purchase intake that adds stock with one INGRESO per item", () => {
    const { state, product, c } = withProduct(2);
    const second = createProduct(state, { ...BASE_INPUT, name: "Flunixin" }, PHARMACIST, c);
    const { state: next, value } = registerIntake(
      second.state,
      {
        supplier: "Droguería del Sur",
        documentNumber: "R-0001-00012345",
        receivedAt: "2026-12-19",
        items: [
          { productId: product.id, quantity: 6 },
          { productId: second.value.id, quantity: 3 },
        ],
      },
      PHARMACIST,
      c,
    );
    assert.equal(stockOf(next, product.id), 8);
    assert.equal(stockOf(next, second.value.id), 3);
    const ingresos = next.movements.filter((m) => m.type === "INGRESO");
    assert.equal(ingresos.length, 2);
    assert.deepEqual(ingresos[0].reference, { kind: "INTAKE", id: value.id, label: "R-0001-00012345" });
    assert.equal(ingresos[0].stockAfter, 8);
    assert.equal(next.intakes.length, 1);
    assert.equal(value.supplier, "Droguería del Sur");
  });

  it("rejects an intake without supplier, document, items or with inactive products", () => {
    const { state, product, c } = withProduct(2);
    const valid = {
      supplier: "Droguería",
      documentNumber: "F-1",
      receivedAt: "2026-12-19",
      items: [{ productId: product.id, quantity: 1 }],
    };
    assert.throws(() => registerIntake(state, { ...valid, supplier: " " }, PHARMACIST, c), {
      message: "El proveedor es obligatorio.",
      field: "supplier",
    });
    assert.throws(() => registerIntake(state, { ...valid, documentNumber: "" }, PHARMACIST, c), {
      message: "El número de remito o factura es obligatorio.",
    });
    assert.throws(() => registerIntake(state, { ...valid, items: [] }, PHARMACIST, c), {
      message: "Agregá al menos un producto.",
    });
    assert.throws(
      () => registerIntake(state, { ...valid, items: [{ productId: product.id, quantity: 0 }] }, PHARMACIST, c),
      { message: "Las cantidades deben ser números enteros mayores a 0." },
    );
    const inactive = setProductActive(state, product.id, false, PHARMACIST, c).state;
    assert.throws(() => registerIntake(inactive, valid, PHARMACIST, c), {
      message: "El producto Florfenicol 30% está inactivo.",
    });
  });

  it("adjusts stock to the counted amount with a mandatory reason", () => {
    const { state, product, c } = withProduct(10);
    const { state: next, value } = adjustStock(
      state,
      { productId: product.id, newStock: 7, reason: "Frasco roto" },
      PHARMACIST,
      c,
    );
    assert.equal(stockOf(next, product.id), 7);
    assert.equal(value.type, "AJUSTE");
    assert.equal(value.quantity, -3);
    assert.equal(value.stockAfter, 7);
    assert.equal(value.reason, "Frasco roto");
  });

  it("rejects adjustments without reason, negative or unchanged", () => {
    const { state, product, c } = withProduct(10);
    assert.throws(() => adjustStock(state, { productId: product.id, newStock: 7, reason: "" }, PHARMACIST, c), {
      message: "El motivo del ajuste es obligatorio.",
    });
    assert.throws(() => adjustStock(state, { productId: product.id, newStock: -1, reason: "x" }, PHARMACIST, c), {
      message: "El stock debe ser un número entero mayor o igual a 0.",
    });
    assert.throws(() => adjustStock(state, { productId: product.id, newStock: 10, reason: "x" }, PHARMACIST, c), {
      message: "El stock no cambió. Cargá el stock contado distinto al actual.",
      field: "newStock",
    });
  });
});

describe("orders", () => {
  function pendingOrder(stock = 10) {
    const { state, product, c } = withProduct(stock);
    const { state: next, value } = createOrder(
      state,
      { area: "TAMBO_1", items: [{ productId: product.id, quantity: 4 }], notes: "Urgente" },
      VET,
      c,
    );
    return { state: next, order: value, product, c };
  }

  it("lets a vet create a pending order for an area with a creation event", () => {
    const { order } = pendingOrder();
    assert.equal(order.number, "PED-0001");
    assert.equal(order.status, "PENDIENTE");
    assert.equal(order.area, "TAMBO_1");
    assert.deepEqual(order.requestedBy, VET);
    assert.equal(order.items[0].requestedQty, 4);
    assert.equal(order.items[0].deliveredQty, null);
    assert.equal(order.items[0].productName, "Florfenicol 30%");
    assert.equal(order.events.length, 1);
    assert.equal(order.events[0].from, null);
    assert.equal(order.events[0].to, "PENDIENTE");
  });

  it("merges repeated products into one item", () => {
    const { state, product, c } = withProduct(10);
    const { value } = createOrder(
      state,
      {
        area: "GUACHERA",
        items: [
          { productId: product.id, quantity: 2 },
          { productId: product.id, quantity: 3 },
        ],
      },
      VET,
      c,
    );
    assert.equal(value.items.length, 1);
    assert.equal(value.items[0].requestedQty, 5);
  });

  it("rejects orders from non-vets, without area, items or with inactive products", () => {
    const { state, product, c } = withProduct(10);
    const valid = { area: "FEEDLOT" as const, items: [{ productId: product.id, quantity: 1 }] };
    assert.throws(() => createOrder(state, valid, PARTERO, c), {
      message: "Solo un veterinario puede realizar esta acción.",
    });
    assert.throws(() => createOrder(state, { ...valid, area: "TAMBO_9" as never }, VET, c), {
      message: "Elegí un área destino válida.",
    });
    assert.throws(() => createOrder(state, { ...valid, items: [] }, VET, c), {
      message: "Agregá al menos un producto.",
    });
    const inactive = setProductActive(state, product.id, false, PHARMACIST, c).state;
    assert.throws(() => createOrder(inactive, valid, VET, c), {
      message: "El producto Florfenicol 30% está inactivo.",
    });
  });

  it("does not touch stock when an order is created", () => {
    const { state, product } = pendingOrder(10);
    assert.equal(stockOf(state, product.id), 10);
  });

  it("lets the vet cancel only a pending order", () => {
    const { state, order, c } = pendingOrder();
    const cancelled = cancelOrder(state, order.id, VET, c);
    assert.equal(cancelled.value.status, "CANCELADO");
    assert.equal(cancelled.value.events.at(-1)?.from, "PENDIENTE");
    const preparing = startPreparation(state, order.id, PHARMACIST, c).state;
    assert.throws(() => cancelOrder(preparing, order.id, VET, c), {
      message: "No se puede pasar el pedido de En preparación a Cancelado.",
    });
  });

  it("runs the full flow with partial delivery and discounts only what was delivered", () => {
    const { state, order, product, c } = pendingOrder(3);
    const preparing = startPreparation(state, order.id, PHARMACIST, c);
    assert.equal(preparing.value.status, "EN_PREPARACION");
    const ready = markReady(preparing.state, order.id, [{ productId: product.id, quantity: 3 }], PHARMACIST, c);
    assert.equal(ready.value.status, "LISTO_PARA_RETIRAR");
    assert.equal(ready.value.items[0].deliveredQty, 3);
    assert.equal(stockOf(ready.state, product.id), 0);
    const egreso = ready.state.movements.find((m) => m.type === "EGRESO_PEDIDO");
    assert.ok(egreso);
    assert.equal(egreso.quantity, -3);
    assert.equal(egreso.area, "TAMBO_1");
    assert.deepEqual(egreso.reference, { kind: "ORDER", id: order.id, label: "PED-0001" });
    assert.deepEqual(egreso.actor, PHARMACIST);
    const picked = markPickedUp(ready.state, order.id, PHARMACIST, c);
    assert.equal(picked.value.status, "RETIRADO");
    assert.deepEqual(
      picked.value.events.map((e) => [e.from, e.to]),
      [
        [null, "PENDIENTE"],
        ["PENDIENTE", "EN_PREPARACION"],
        ["EN_PREPARACION", "LISTO_PARA_RETIRAR"],
        ["LISTO_PARA_RETIRAR", "RETIRADO"],
      ],
    );
  });

  it("validates delivered quantities", () => {
    const { state, order, product, c } = pendingOrder(3);
    const preparing = startPreparation(state, order.id, PHARMACIST, c).state;
    assert.throws(() => markReady(preparing, order.id, [{ productId: product.id, quantity: 5 }], PHARMACIST, c), {
      message: "La cantidad entregada de Florfenicol 30% debe estar entre 0 y 4.",
      field: `delivered.${product.id}`,
    });
    assert.throws(() => markReady(preparing, order.id, [{ productId: product.id, quantity: 4 }], PHARMACIST, c), {
      message: "No hay stock suficiente de Florfenicol 30% (disponible: 3).",
    });
    assert.throws(() => markReady(preparing, order.id, [{ productId: product.id, quantity: 0 }], PHARMACIST, c), {
      message: "No hay nada para entregar. Si no podés entregar el pedido, rechazalo.",
    });
  });

  it("only lets the pharmacy manager move orders through preparation", () => {
    const { state, order, c } = pendingOrder();
    assert.throws(() => startPreparation(state, order.id, VET, c), {
      message: "Solo el encargado de farmacia puede realizar esta acción.",
    });
  });

  it("rejects pending or preparing orders with a mandatory reason", () => {
    const { state, order, c } = pendingOrder();
    assert.throws(() => rejectOrder(state, order.id, " ", PHARMACIST, c), {
      message: "El motivo del rechazo es obligatorio.",
    });
    const rejected = rejectOrder(state, order.id, "Sin stock", PHARMACIST, c);
    assert.equal(rejected.value.status, "RECHAZADO");
    assert.equal(rejected.value.rejectionReason, "Sin stock");
    assert.equal(rejected.value.events.at(-1)?.note, "Sin stock");
    const preparing = startPreparation(state, order.id, PHARMACIST, c).state;
    assert.equal(rejectOrder(preparing, order.id, "Sin stock", PHARMACIST, c).value.status, "RECHAZADO");
  });

  it("does not reject orders that already left the shelf", () => {
    const { state, order, product, c } = pendingOrder();
    const preparing = startPreparation(state, order.id, PHARMACIST, c).state;
    const ready = markReady(preparing, order.id, [{ productId: product.id, quantity: 4 }], PHARMACIST, c).state;
    assert.throws(() => rejectOrder(ready, order.id, "x", PHARMACIST, c), PharmacyError);
  });

  it("does not mutate the previous state", () => {
    const { state, order, c } = pendingOrder();
    const snapshot = structuredClone(state);
    startPreparation(state, order.id, PHARMACIST, c);
    assert.deepEqual(state, snapshot);
  });
});
