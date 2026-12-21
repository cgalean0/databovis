import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adjustAreaStock,
  areaMovementsOf,
  areaStockOf,
  createOrder,
  createProduct,
  emptyPharmacyState,
  listAreaStock,
  markPickedUp,
  markReady,
  registerAreaConsumption,
  startPreparation,
  type CommandContext,
} from "./rules.ts";
import type { Actor, PharmacyState, ProductInput } from "./types.ts";

const PHARMACIST: Actor = { id: "U-FARM", name: "Laura Farmacia", role: "ENCARGADO_FARMACIA", areas: ["FARMACIA"] };
const VET: Actor = { id: "U-VET", name: "Dr. Vet", role: "VETERINARIO", areas: ["GUACHERA", "PREPARTO", "RECRIA", "TAMBO_1", "TAMBO_2", "FEEDLOT"] };

function ctx(): CommandContext {
  let seq = 0;
  return { now: "2026-12-20T10:00:00.000Z", newId: () => `id-${++seq}` };
}

const INPUT: ProductInput = {
  name: "Florfenicol 30%",
  activeIngredient: "Florfenicol",
  presentationType: "FRASCO",
  presentationContent: "100 ml",
  laboratory: "Biogénesis Bagó",
  category: "ANTIBIOTICO",
  minStock: 2,
};

/** Two products, one order for TAMBO_1 delivered partially (4 -> 3) and marked ready. */
function readyOrder() {
  const c = ctx();
  let state: PharmacyState = emptyPharmacyState();
  const a = createProduct(state, { ...INPUT, initialStock: 3 }, PHARMACIST, c);
  const b = createProduct(a.state, { ...INPUT, name: "Flunixin", initialStock: 5 }, PHARMACIST, c);
  state = b.state;
  const order = createOrder(
    state,
    {
      area: "TAMBO_1",
      items: [
        { productId: a.value.id, quantity: 4 },
        { productId: b.value.id, quantity: 1 },
      ],
    },
    VET,
    c,
  );
  state = startPreparation(order.state, order.value.id, PHARMACIST, c).state;
  state = markReady(
    state,
    order.value.id,
    [
      { productId: a.value.id, quantity: 3 },
      { productId: b.value.id, quantity: 0 },
    ],
    PHARMACIST,
    c,
  ).state;
  return { state, order: order.value, florfenicol: a.value, flunixin: b.value, c };
}

function withAreaStock() {
  const r = readyOrder();
  return { ...r, state: markPickedUp(r.state, r.order.id, PHARMACIST, r.c).state };
}

describe("area stock", () => {
  it("starts empty", () => {
    const state = emptyPharmacyState();
    assert.deepEqual(state.areaStock, []);
    assert.deepEqual(state.areaMovements, []);
    assert.deepEqual(listAreaStock(state, "GUACHERA"), []);
  });

  it("receives the delivered quantities into the order's area on pickup", () => {
    const { state, florfenicol, flunixin, order } = withAreaStock();
    assert.equal(areaStockOf(state, "TAMBO_1", florfenicol.id), 3);
    assert.equal(areaStockOf(state, "TAMBO_1", flunixin.id), 0);
    assert.equal(areaStockOf(state, "GUACHERA", florfenicol.id), 0);
    // One RECEPCION per item delivered (> 0).
    assert.equal(state.areaMovements.length, 1);
    const [movement] = state.areaMovements;
    assert.equal(movement.type, "RECEPCION");
    assert.equal(movement.area, "TAMBO_1");
    assert.equal(movement.quantity, 3);
    assert.equal(movement.stockAfter, 3);
    assert.deepEqual(movement.reference, { kind: "ORDER", id: order.id, label: "PED-0001" });
    assert.deepEqual(movement.actor, PHARMACIST);
  });

  it("does not touch area stock before pickup", () => {
    const { state, florfenicol } = readyOrder();
    assert.equal(areaStockOf(state, "TAMBO_1", florfenicol.id), 0);
    assert.equal(state.areaMovements.length, 0);
  });

  it("accumulates receptions across orders", () => {
    const { state, flunixin, c } = withAreaStock();
    let next = state;
    for (const quantity of [1, 2]) {
      const order = createOrder(next, { area: "TAMBO_1", items: [{ productId: flunixin.id, quantity }] }, VET, c);
      next = startPreparation(order.state, order.value.id, PHARMACIST, c).state;
      next = markReady(next, order.value.id, [{ productId: flunixin.id, quantity }], PHARMACIST, c).state;
      next = markPickedUp(next, order.value.id, PHARMACIST, c).state;
    }
    assert.equal(areaStockOf(next, "TAMBO_1", flunixin.id), 3);
    assert.deepEqual(
      next.areaMovements.filter((m) => m.productId === flunixin.id).map((m) => m.stockAfter),
      [1, 3],
    );
  });

  it("lists the area stock joined with product data, sorted by name", () => {
    const { state } = withAreaStock();
    const rows = listAreaStock(state, "TAMBO_1");
    assert.deepEqual(
      rows.map((r) => [r.product.name, r.quantity]),
      [["Florfenicol 30%", 3]],
    );
  });

  it("lets a vet register consumption that lowers the area stock", () => {
    const { state, florfenicol, c } = withAreaStock();
    const { state: next, value } = registerAreaConsumption(
      state,
      { area: "TAMBO_1", productId: florfenicol.id, quantity: 2, note: "Vaca 1234, mastitis" },
      VET,
      c,
    );
    assert.equal(areaStockOf(next, "TAMBO_1", florfenicol.id), 1);
    assert.equal(value.type, "CONSUMO");
    assert.equal(value.quantity, -2);
    assert.equal(value.stockAfter, 1);
    assert.equal(value.reason, "Vaca 1234, mastitis");
    assert.deepEqual(value.actor, VET);
  });

  it("rejects invalid consumption", () => {
    const { state, florfenicol, c } = withAreaStock();
    const valid = { area: "TAMBO_1" as const, productId: florfenicol.id, quantity: 1 };
    assert.throws(() => registerAreaConsumption(state, valid, PHARMACIST, c), {
      message: "Solo un veterinario puede realizar esta acción.",
    });
    assert.throws(() => registerAreaConsumption(state, { ...valid, quantity: 0 }, VET, c), {
      message: "La cantidad debe ser un número entero mayor a 0.",
      field: "quantity",
    });
    assert.throws(() => registerAreaConsumption(state, { ...valid, quantity: 4 }, VET, c), {
      message: "No hay stock suficiente de Florfenicol 30% en Tambo 1 (disponible: 3).",
      field: "quantity",
    });
    assert.throws(() => registerAreaConsumption(state, { ...valid, area: "TAMBO_9" as never }, VET, c), {
      message: "Elegí un área destino válida.",
    });
  });

  it("lets a vet adjust the area stock to the counted amount with a reason", () => {
    const { state, florfenicol, c } = withAreaStock();
    const { state: next, value } = adjustAreaStock(
      state,
      { area: "TAMBO_1", productId: florfenicol.id, newStock: 5, reason: "Conteo físico" },
      VET,
      c,
    );
    assert.equal(areaStockOf(next, "TAMBO_1", florfenicol.id), 5);
    assert.equal(value.type, "AJUSTE");
    assert.equal(value.quantity, 2);
    assert.equal(value.reason, "Conteo físico");
  });

  it("rejects adjustments without reason, negative or unchanged", () => {
    const { state, florfenicol, c } = withAreaStock();
    const base = { area: "TAMBO_1" as const, productId: florfenicol.id };
    assert.throws(() => adjustAreaStock(state, { ...base, newStock: 1, reason: " " }, VET, c), {
      message: "El motivo del ajuste es obligatorio.",
      field: "reason",
    });
    assert.throws(() => adjustAreaStock(state, { ...base, newStock: -1, reason: "x" }, VET, c), {
      field: "newStock",
    });
    assert.throws(() => adjustAreaStock(state, { ...base, newStock: 3, reason: "x" }, VET, c), {
      field: "newStock",
    });
  });
});

describe("RECRIA area", () => {
  it("runs an order end to end: create, prepare, deliver, pick up, consume", () => {
    const c = ctx();
    const product = createProduct(emptyPharmacyState(), { ...INPUT, initialStock: 10 }, PHARMACIST, c);
    const order = createOrder(product.state, { area: "RECRIA", items: [{ productId: product.value.id, quantity: 4 }] }, VET, c);
    assert.equal(order.value.area, "RECRIA");
    let state = startPreparation(order.state, order.value.id, PHARMACIST, c).state;
    state = markReady(state, order.value.id, [{ productId: product.value.id, quantity: 4 }], PHARMACIST, c).state;
    state = markPickedUp(state, order.value.id, PHARMACIST, c).state;
    assert.equal(areaStockOf(state, "RECRIA", product.value.id), 4);
    assert.equal(areaStockOf(state, "GUACHERA", product.value.id), 0);
    state = registerAreaConsumption(state, { area: "RECRIA", productId: product.value.id, quantity: 1, note: "Neumonía" }, VET, c).state;
    assert.equal(areaStockOf(state, "RECRIA", product.value.id), 3);
    assert.deepEqual(listAreaStock(state, "RECRIA").map((r) => r.quantity), [3]);
  });

  it("is a labeled pharmacy area next to the existing ones", async () => {
    const { AREAS, AREA_LABELS } = await import("./types.ts");
    assert.equal(AREA_LABELS.RECRIA, "Recría");
    assert.deepEqual([...AREAS], ["GUACHERA", "PREPARTO", "TAMBO_1", "TAMBO_2", "FEEDLOT", "RECRIA"]);
  });
});

describe("areaMovementsOf (feature 026 S12)", () => {
  const move = (id: string, area: "GUACHERA" | "RECRIA") =>
    ({ id, area, productId: "p", productName: "P", type: "CONSUMO", quantity: -1, at: "2026-12-21T10:00:00", by: "v" }) as never;

  it("lists every movement of the area, newest first, so older ones are reached by page", () => {
    const movements = Array.from({ length: 12 }, (_, i) => move(`g${i + 1}`, "GUACHERA"));
    const list = areaMovementsOf([...movements, move("r1", "RECRIA")], "GUACHERA");
    assert.equal(list.length, 12);
    assert.deepEqual(list.slice(0, 2).map((m: { id: string }) => m.id), ["g12", "g11"]);
    assert.equal((list.at(-1) as { id: string }).id, "g1");
  });
});
