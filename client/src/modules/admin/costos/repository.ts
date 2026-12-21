import { createBrowserCostSettingsRepository } from "./adapters/localStorageCostSettingsRepository.ts";
import { seedCostSettings } from "./data/seed.ts";
import type { CostSettingsRepository } from "./ports/CostSettingsRepository.ts";

// Composition root of the cost settings (spec 025, D-08). Swap this line for
// an HTTP adapter when the settings move to the server; the screen stays.
// Lazy, so the browser storage is only touched when the screen opens.
let instance: CostSettingsRepository | null = null;

export function costSettingsRepository(): CostSettingsRepository {
  instance ??= createBrowserCostSettingsRepository(seedCostSettings);
  return instance;
}
