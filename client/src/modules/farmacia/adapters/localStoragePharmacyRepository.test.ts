import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seedPharmacyState, SEED_PHARMACIST, SEED_VET } from "../data/seed.ts";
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
      { area: "FEEDLOT", items: [{ productId: product.id, quantity: 1 }] },
      SEED_VET,
    );
    const snapshot = await repo(storage).getSnapshot();
    assert.equal(snapshot.orders.find((o) => o.id === order.id)?.status, "PENDIENTE");
    assert.equal(order.createdAt, "2026-12-20T12:00:00.000Z");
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
  it("includes shortages, a ready order and a pending order", () => {
    const state = seedPharmacyState();
    assert.ok(state.products.some((p) => p.stock < p.minStock));
    assert.deepEqual(
      state.orders.map((o) => [o.number, o.status]),
      [
        ["PED-0001", "LISTO_PARA_RETIRAR"],
        ["PED-0002", "PENDIENTE"],
      ],
    );
  });
});
