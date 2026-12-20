import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seedPharmacyState, SEED_PHARMACIST, SEED_VET } from "../data/seed.ts";
import type { Actor } from "../domain/types.ts";

// The recría vet in charge (spec 021 S5: a vet orders only for the areas in charge).
const RECRIA_VET: Actor = { id: "vet.recria@campo.com", name: "Dra. Ana Quiroga", role: "VETERINARIO", areas: ["RECRIA"] };
import {
  createLocalStoragePharmacyRepository,
  PHARMACY_STORAGE_KEY,
  type KeyValueStorage,
} from "./localStoragePharmacyRepository.ts";

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

function repo(storage: KeyValueStorage) {
  let seq = 0;
  return createLocalStoragePharmacyRepository({
    storage,
    seed: seedPharmacyState,
    now: () => "2026-12-20T12:00:00.000Z",
    newId: () => `t-${++seq}`,
  });
}

describe("localStorage pharmacy repository", () => {
  it("seeds empty storage and persists the seed", async () => {
    const storage = memoryStorage();
    const snapshot = await repo(storage).getSnapshot();
    assert.equal(snapshot.products.length, 12);
    assert.ok(storage.data.has(PHARMACY_STORAGE_KEY));
  });

  it("falls back to the seed when stored data is corrupt", async () => {
    const storage = memoryStorage({ [PHARMACY_STORAGE_KEY]: "{not json" });
    const snapshot = await repo(storage).getSnapshot();
    assert.equal(snapshot.products.length, 12);
  });

  it("persists commands so a new instance sees them", async () => {
    const storage = memoryStorage();
    const first = repo(storage);
    const product = (await first.getSnapshot()).products[0];
    const order = await first.createOrder(
      { area: "GUACHERA", items: [{ productId: product.id, quantity: 1 }] },
      SEED_VET,
    );
    const snapshot = await repo(storage).getSnapshot();
    assert.equal(snapshot.orders.find((o) => o.id === order.id)?.status, "PENDIENTE");
    assert.equal(order.createdAt, "2026-12-20T12:00:00.000Z");
  });

  it("migrates data saved before area stock existed without losing it", async () => {
    const legacy: Record<string, unknown> = { ...seedPharmacyState() };
    delete legacy.areaStock;
    delete legacy.areaMovements;
    delete legacy.balances;
    legacy.counters = { product: 12, order: 3, shortageDoc: 0 };
    const storage = memoryStorage({ [PHARMACY_STORAGE_KEY]: JSON.stringify(legacy) });
    const repository = repo(storage);
    const snapshot = await repository.getSnapshot();
    assert.equal(snapshot.orders.length, (legacy.orders as unknown[]).length);
    assert.ok(Array.isArray(snapshot.areaStock));
    assert.ok(Array.isArray(snapshot.areaMovements));
    assert.deepEqual(snapshot.balances, []);
    // The balance counter starts at zero, so the first balance is BAL-0001.
    const balance = await repository.openBalance(SEED_PHARMACIST);
    assert.equal(balance.number, "BAL-0001");
    // The ready seed order can be picked up and lands in its area.
    const ready = snapshot.orders.find((o) => o.status === "LISTO_PARA_RETIRAR")!;
    await repository.markPickedUp(ready.id, SEED_PHARMACIST);
    const after = await repo(storage).getSnapshot();
    assert.ok(after.areaStock.some((e) => e.area === ready.area && e.quantity > 0));
  });

  it("lets legacy saved data (no RECRIA entries) receive an order and stock for RECRIA", async () => {
    const legacy = seedPharmacyState();
    assert.ok(!legacy.areaStock.some((e) => (e.area as string) === "RECRIA"));
    const storage = memoryStorage({ [PHARMACY_STORAGE_KEY]: JSON.stringify(legacy) });
    const repository = repo(storage);
    const product = (await repository.getSnapshot()).products.find((p) => p.stock >= 2)!;
    const order = await repository.createOrder(
      { area: "RECRIA", items: [{ productId: product.id, quantity: 2 }] },
      RECRIA_VET,
    );
    await repository.startPreparation(order.id, SEED_PHARMACIST);
    await repository.markReady(order.id, [{ productId: product.id, quantity: 2 }], SEED_PHARMACIST);
    await repository.markPickedUp(order.id, SEED_PHARMACIST);
    const after = await repo(storage).getSnapshot();
    assert.equal(
      after.areaStock.find((e) => e.area === "RECRIA" && e.productId === product.id)?.quantity,
      2,
    );
  });

  it("persists area consumption", async () => {
    const storage = memoryStorage();
    const repository = repo(storage);
    const [entry] = (await repository.getSnapshot()).areaStock;
    const movement = await repository.registerAreaConsumption(
      { area: entry.area, productId: entry.productId, quantity: 1 },
      SEED_VET,
    );
    const snapshot = await repo(storage).getSnapshot();
    assert.equal(movement.type, "CONSUMO");
    assert.equal(
      snapshot.areaStock.find((e) => e.area === entry.area && e.productId === entry.productId)?.quantity,
      entry.quantity - 1,
    );
  });

  it("propagates domain errors and leaves storage untouched", async () => {
    const storage = memoryStorage();
    const repository = repo(storage);
    await repository.getSnapshot();
    const before = storage.data.get(PHARMACY_STORAGE_KEY);
    await assert.rejects(
      repository.createProduct(
        {
          name: "X",
          activeIngredient: "",
          presentationType: "FRASCO",
          presentationContent: "",
          laboratory: "",
          category: "OTROS",
          minStock: 0,
        },
        SEED_PHARMACIST,
      ),
      { name: "PharmacyError" },
    );
    assert.equal(storage.data.get(PHARMACY_STORAGE_KEY), before);
  });
});

describe("pharmacy seed", () => {
  it("includes shortages, a ready, a pending and a picked-up order with area stock", () => {
    const state = seedPharmacyState();
    assert.ok(state.products.some((p) => p.stock < p.minStock));
    assert.deepEqual(
      state.orders.map((o) => [o.number, o.status]),
      [
        ["PED-0001", "LISTO_PARA_RETIRAR"],
        ["PED-0002", "PENDIENTE"],
        ["PED-0003", "RETIRADO"],
      ],
    );
    // Preparto received PED-0003 (Oxitocina 3, Flunixin 2) and used one Oxitocina.
    const preparto = state.areaStock.filter((e) => e.area === "PREPARTO").map((e) => e.quantity);
    assert.deepEqual(preparto, [2, 2]);
    assert.deepEqual(
      state.areaMovements.map((m) => m.type),
      ["RECEPCION", "RECEPCION", "CONSUMO"],
    );
  });
});
