import * as rules from "../domain/rules.ts";
import type { CommandContext, CommandResult } from "../domain/rules.ts";
import { DEFAULT_DIET_BASIS, type CostSettings } from "../domain/types.ts";
import type { CostSettingsRepository } from "../ports/CostSettingsRepository.ts";

export const COST_SETTINGS_STORAGE_KEY = "databovis.costos.v1";

/** The subset of the Web Storage API the adapter needs. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LocalStorageCostSettingsOptions {
  storage: KeyValueStorage;
  seed: () => CostSettings;
  key?: string;
  now?: () => Date;
  newId?: () => string;
  /** Hook for cross-tab notifications; receives a callback, returns an unsubscribe. */
  onExternalChange?: (notify: () => void) => () => void;
}

type StoredV1 = Omit<CostSettings, "version" | "dietBasis"> & { version: 1 };

function hasCollections(v: Record<string, unknown>): boolean {
  return [v.milk, v.drugs, v.diets, v.cpi, v.changes].every(Array.isArray);
}

function isCostSettings(value: unknown): value is CostSettings {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v.version === 2 && (v.dietBasis === "TAL_CUAL" || v.dietBasis === "MS") && hasCollections(v);
}

function isV1(value: unknown): value is StoredV1 {
  return Boolean(value) && typeof value === "object" && (value as Record<string, unknown>).version === 1 && hasCollections(value as Record<string, unknown>);
}

/**
 * D-13: version 1 had no diet basis nor generic price as fed. Everything saved
 * is kept; the basis takes the default and the generic diets missing from the
 * saved data come from the seed, with their seed history entry.
 */
function migrateV1(saved: StoredV1, seed: CostSettings): CostSettings {
  const known = new Set(saved.diets.map((d) => d.dietId));
  const added = seed.diets.filter((d) => !known.has(d.dietId));
  const addedIds = new Set(added.map((d) => d.dietId));
  const addedChanges = seed.changes.filter((c) => c.target.kind === "dietPrice" && addedIds.has(c.target.dietId));
  return {
    ...saved,
    version: 2,
    dietBasis: DEFAULT_DIET_BASIS,
    diets: [...saved.diets, ...added],
    changes: [...saved.changes, ...addedChanges],
  };
}

/** Local calendar date, so a change made at 22:00 in Argentina is not dated tomorrow. */
function localDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function createLocalStorageCostSettingsRepository(options: LocalStorageCostSettingsOptions): CostSettingsRepository {
  const key = options.key ?? COST_SETTINGS_STORAGE_KEY;
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? (() => crypto.randomUUID());
  let issue: string | null = null;

  function read(): CostSettings {
    const raw = options.storage.getItem(key);
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (isCostSettings(parsed)) return parsed;
        if (isV1(parsed)) {
          const migrated = migrateV1(parsed, options.seed());
          options.storage.setItem(key, JSON.stringify(migrated));
          return migrated;
        }
      } catch {
        // Handled below.
      }
      // Corrupt data is kept aside, never overwritten silently.
      options.storage.setItem(`${key}.corrupto`, raw);
      issue = "Los costos guardados estaban dañados: se guardó una copia y se volvieron a cargar los valores de referencia.";
    }
    const seeded = options.seed();
    options.storage.setItem(key, JSON.stringify(seeded));
    return seeded;
  }

  async function run<T>(command: (state: CostSettings, ctx: CommandContext) => CommandResult<T>): Promise<T> {
    const at = now();
    const { state, value } = command(read(), { now: at.toISOString(), today: localDate(at), newId });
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
    loadIssue: () => issue,
    changeMilkPrice: (input, actor) => run((s, c) => rules.changeMilkPrice(s, input, actor, c)),
    changeDrugPrice: (input, actor) => run((s, c) => rules.changeDrugPrice(s, input, actor, c)),
    setDrugAliases: (input, actor) => run((s, c) => rules.setDrugAliases(s, input, actor, c)),
    changeDietPrice: (input, actor) => run((s, c) => rules.changeDietPrice(s, input, actor, c)),
    setCpi: (input, actor) => run((s, c) => rules.setCpi(s, input, actor, c)),
    setDietBasis: (input, actor) => run((s, c) => rules.setDietBasis(s, input, actor, c)),
  };
}

/** Browser wiring: window.localStorage plus `storage` events from other tabs. */
export function createBrowserCostSettingsRepository(seed: () => CostSettings): CostSettingsRepository {
  return createLocalStorageCostSettingsRepository({
    storage: window.localStorage,
    seed,
    onExternalChange(notify) {
      const handler = (event: StorageEvent) => {
        if (event.key === COST_SETTINGS_STORAGE_KEY) notify();
      };
      window.addEventListener("storage", handler);
      return () => window.removeEventListener("storage", handler);
    },
  });
}
