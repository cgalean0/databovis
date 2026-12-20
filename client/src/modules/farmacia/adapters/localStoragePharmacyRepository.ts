import * as rules from "../domain/rules.ts";
import { createShortageDoc } from "../domain/shortages.ts";
import * as balances from "../domain/balances.ts";
import type { CommandContext, CommandResult } from "../domain/rules.ts";
import type { PharmacyState } from "../domain/types.ts";
import type { PharmacyRepository } from "../ports/PharmacyRepository.ts";

export const PHARMACY_STORAGE_KEY = "databovis.farmacia.v1";

/** The subset of the Web Storage API the adapter needs. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LocalStoragePharmacyOptions {
  storage: KeyValueStorage;
  seed: () => PharmacyState;
  key?: string;
  now?: () => string;
  newId?: () => string;
  /** Hook for cross-tab notifications; receives a callback, returns an unsubscribe. */
  onExternalChange?: (notify: () => void) => () => void;
}

/** Fills collections added after the first release, so older saved data keeps working. */
function migrate(value: PharmacyState): PharmacyState {
  return {
    ...value,
    areaStock: Array.isArray(value.areaStock) ? value.areaStock : [],
    areaMovements: Array.isArray(value.areaMovements) ? value.areaMovements : [],
    balances: Array.isArray(value.balances) ? value.balances : [],
    counters: { ...value.counters, balance: value.counters.balance ?? 0 },
  };
}

function isPharmacyState(value: unknown): value is PharmacyState {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    Array.isArray(v.products) &&
    Array.isArray(v.movements) &&
    Array.isArray(v.intakes) &&
    Array.isArray(v.orders) &&
    Array.isArray(v.shortageDocs) &&
    typeof v.counters === "object" &&
    v.counters !== null
  );
}

export function createLocalStoragePharmacyRepository(options: LocalStoragePharmacyOptions): PharmacyRepository {
  const key = options.key ?? PHARMACY_STORAGE_KEY;
  const now = options.now ?? (() => new Date().toISOString());
  const newId = options.newId ?? (() => crypto.randomUUID());

  function read(): PharmacyState {
    const raw = options.storage.getItem(key);
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (isPharmacyState(parsed)) return migrate(parsed);
      } catch {
        // Corrupt data falls back to the seed below.
      }
    }
    const seeded = options.seed();
    options.storage.setItem(key, JSON.stringify(seeded));
    return seeded;
  }

  async function run<T>(command: (state: PharmacyState, ctx: CommandContext) => CommandResult<T>): Promise<T> {
    const { state, value } = command(read(), { now: now(), newId });
    options.storage.setItem(key, JSON.stringify(state));
    return value;
  }

  return {
    async getSnapshot() {
      return read();
    },
    subscribe(listener) {
      return options.onExternalChange?.(listener) ?? (() => {});
    },
    createProduct: (input, actor) => run((s, c) => rules.createProduct(s, input, actor, c)),
    updateProduct: (id, input, actor) => run((s, c) => rules.updateProduct(s, id, input, actor, c)),
    setProductActive: (id, active, actor) => run((s, c) => rules.setProductActive(s, id, active, actor, c)),
    registerIntake: (input, actor) => run((s, c) => rules.registerIntake(s, input, actor, c)),
    adjustStock: (input, actor) => run((s, c) => rules.adjustStock(s, input, actor, c)),
    createShortageDoc: (lines, actor) => run((s, c) => createShortageDoc(s, lines, actor, c)),
    createOrder: (input, actor) => run((s, c) => rules.createOrder(s, input, actor, c)),
    cancelOrder: (id, actor) => run((s, c) => rules.cancelOrder(s, id, actor, c)),
    startPreparation: (id, actor) => run((s, c) => rules.startPreparation(s, id, actor, c)),
    markReady: (id, delivered, actor) => run((s, c) => rules.markReady(s, id, delivered, actor, c)),
    markPickedUp: (id, actor) => run((s, c) => rules.markPickedUp(s, id, actor, c)),
    rejectOrder: (id, reason, actor) => run((s, c) => rules.rejectOrder(s, id, reason, actor, c)),
    registerAreaConsumption: (input, actor) => run((s, c) => rules.registerAreaConsumption(s, input, actor, c)),
    adjustAreaStock: (input, actor) => run((s, c) => rules.adjustAreaStock(s, input, actor, c)),
    openBalance: (actor) => run((s, c) => balances.openBalance(s, actor, c)),
    saveBalanceCounts: (id, counts, actor) => run((s, c) => balances.saveBalanceCounts(s, id, counts, actor, c)),
    closeBalance: (id, actor) => run((s, c) => balances.closeBalance(s, id, actor, c)),
    discardBalance: (id, actor) => run((s, c) => balances.discardBalance(s, id, actor, c)),
  };
}

/** Browser wiring: window.localStorage plus `storage` events from other tabs. */
export function createBrowserPharmacyRepository(seed: () => PharmacyState): PharmacyRepository {
  return createLocalStoragePharmacyRepository({
    storage: window.localStorage,
    seed,
    onExternalChange(notify) {
      const handler = (event: StorageEvent) => {
        if (event.key === PHARMACY_STORAGE_KEY) notify();
      };
      window.addEventListener("storage", handler);
      return () => window.removeEventListener("storage", handler);
    },
  });
}
