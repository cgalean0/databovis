import { createBrowserPharmacyRepository } from "./adapters/localStoragePharmacyRepository";
import { seedPharmacyState } from "./data/seed";
import type { PharmacyRepository } from "./ports/PharmacyRepository";

// Composition root for the pharmacy module. Swap this line for an HTTP
// adapter when the backend exists; nothing else in the UI changes.
export const pharmacyRepository: PharmacyRepository = createBrowserPharmacyRepository(seedPharmacyState);
