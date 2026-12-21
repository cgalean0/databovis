import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CostSettingsError, emptyCostSettings } from "../domain/rules.ts";
import type { Actor, CostSettings } from "../domain/types.ts";
import { COST_SETTINGS_STORAGE_KEY, createLocalStorageCostSettingsRepository, type KeyValueStorage } from "./localStorageCostSettingsRepository.ts";

const ADMIN: Actor = { id: "admin@campo.com", name: "Ana Admin", role: "ADMIN" };

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

function seed(): CostSettings {
  return { ...emptyCostSettings(), milk: [{ validFrom: "2026-11-01", value: 559.41 }] };
}

function repo(storage: KeyValueStorage) {
  let seq = 0;
  return createLocalStorageCostSettingsRepository({
    storage,
    seed,
    now: () => new Date(2026, 11, 21, 22, 30),
    newId: () => `id-${++seq}`,
  });
}

describe("adaptador localStorage de costos (D-08, AC-10)", () => {
  it("carga el seed cuando no hay nada guardado", async () => {
    const storage = memoryStorage();
    const snapshot = await repo(storage).getSnapshot();
    assert.equal(snapshot.milk[0].value, 559.41);
    assert.ok(storage.data[COST_SETTINGS_STORAGE_KEY]);
  });

  it("persiste un cambio y otra instancia lo lee", async () => {
    const storage = memoryStorage();
    await repo(storage).changeMilkPrice({ value: 600, validFrom: "2026-12-21", reason: "Precio de diciembre" }, ADMIN);
    const snapshot = await repo(storage).getSnapshot();
    assert.deepEqual(snapshot.milk.map((m) => m.value), [559.41, 600]);
    assert.equal(snapshot.changes[0].at.startsWith("2026-12-2"), true);
  });

  it("usa la fecha local para validar la vigencia", async () => {
    // 22:30 del 21/12 local: una vigencia del 21/12 es válida aunque en UTC ya sea 22/12 o siga siendo 21/12.
    const storage = memoryStorage();
    await assert.doesNotReject(repo(storage).changeMilkPrice({ value: 600, validFrom: "2026-12-21", reason: "Fecha local" }, ADMIN));
    await assert.rejects(repo(storage).changeMilkPrice({ value: 600, validFrom: "2026-12-22", reason: "Fecha futura" }, ADMIN), CostSettingsError);
  });

  it("un dato dañado se respalda, se informa y no se pisa en silencio", async () => {
    const storage = memoryStorage({ [COST_SETTINGS_STORAGE_KEY]: "{no es json" });
    const repository = repo(storage);
    const snapshot = await repository.getSnapshot();
    assert.equal(snapshot.milk[0].value, 559.41);
    assert.equal(storage.data[`${COST_SETTINGS_STORAGE_KEY}.corrupto`], "{no es json");
    assert.match(repository.loadIssue() ?? "", /dañados/);
  });

  it("migra los datos de la versión 1: base tal cual y genérico tal cual, sin perder lo cargado (D-13)", async () => {
    const v1 = {
      version: 1,
      milk: [{ validFrom: "2026-11-01", value: 559.41 }, { validFrom: "2026-12-21", value: 600 }],
      drugs: [],
      diets: [{ dietId: "GENERICA", name: "Genérica", prices: [{ validFrom: "2026-12-21", value: 357.87 }] }],
      cpi: [],
      changes: [{ id: "c1", target: { kind: "milk" }, from: 559.41, to: 600, validFrom: "2026-12-21", reason: "Precio de diciembre", actor: { id: "a", name: "Ana" }, at: "2026-12-21T12:00:00.000Z" }],
    };
    const asFed = { dietId: "GENERICA_TAL_CUAL", name: "Genérica (tal cual)", prices: [{ validFrom: "2026-12-21", value: 178.94 }] };
    const asFedChange = { ...v1.changes[0], id: "seed-tal-cual", target: { kind: "dietPrice", dietId: "GENERICA_TAL_CUAL" }, from: null, to: 178.94 };
    const storage = memoryStorage({ [COST_SETTINGS_STORAGE_KEY]: JSON.stringify(v1) });
    const repository = createLocalStorageCostSettingsRepository({
      storage,
      seed: () => ({ ...emptyCostSettings(), diets: [asFed], changes: [asFedChange as CostSettings["changes"][number]] }),
    });

    const snapshot = await repository.getSnapshot();
    assert.equal(snapshot.version, 2);
    assert.equal(snapshot.dietBasis, "TAL_CUAL");
    assert.deepEqual(snapshot.milk.map((m) => m.value), [559.41, 600]);
    assert.deepEqual(snapshot.diets.map((d) => d.dietId), ["GENERICA", "GENERICA_TAL_CUAL"]);
    assert.deepEqual(snapshot.changes.map((c) => c.id), ["c1", "seed-tal-cual"]);
    assert.equal(storage.data[`${COST_SETTINGS_STORAGE_KEY}.corrupto`], undefined);
    assert.equal(repository.loadIssue(), null);
  });

  it("cambia la base y la persiste", async () => {
    const storage = memoryStorage();
    await repo(storage).setDietBasis({ basis: "MS", reason: "El vet carga kg de MS" }, ADMIN);
    assert.equal((await repo(storage).getSnapshot()).dietBasis, "MS");
  });

  it("un rechazo del dominio no guarda nada", async () => {
    const storage = memoryStorage();
    const repository = repo(storage);
    await repository.getSnapshot();
    const before = storage.data[COST_SETTINGS_STORAGE_KEY];
    await assert.rejects(repository.changeMilkPrice({ value: -5, validFrom: "2026-12-21", reason: "Valor inválido" }, ADMIN));
    assert.equal(storage.data[COST_SETTINGS_STORAGE_KEY], before);
  });
});
