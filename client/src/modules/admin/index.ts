// Admin module barrel export
export { default as AdminDashboard } from "./views/AdminDashboard";
export { default as AdminReport } from "./views/AdminReport";
export { default as AdminEntry } from "./views/AdminEntry";
// Cost settings (spec 025) for the cost per calf and per heifer (026).
export { useCostSettings } from "./costos/hooks/useCostSettings";
export { costSettingsRepository } from "./costos/repository";
export { priceAt, resolvePrice, toTodayPesos } from "./costos/domain/rules";
export { doseCost, valueDoses } from "./costos/domain/drugPricing";
export type { CostSettings } from "./costos/domain/types";
// Calves with death, exit and recría dates (feature 027: guachera vet dashboard).
export { useAdminHealthData } from "./hooks/useAdminHealthData";
