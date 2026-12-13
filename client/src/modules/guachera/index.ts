// Guachera module barrel export
export { useGuacheraState } from "./hooks/useGuacheraState";
export type { UseGuacheraStateParams, ExitReadiness } from "./hooks/useGuacheraState";
export { useTransferQueue } from "./hooks/useTransferQueue";
export type { UseTransferQueueParams, UseTransferQueueReturn } from "./hooks/useTransferQueue";

// Guachera views
export { default as GuacheraTransferQueue } from "./views/GuacheraTransferQueue";
export { default as GuacheraOverview } from "./views/GuacheraOverview";
export { default as AdmissionDialog } from "./components/AdmissionDialog";
export { default as ExitDialog } from "./components/ExitDialog";
export { default as GuacheraEtapas } from "./views/GuacheraEtapas";
export { default as GuacheraLitros } from "./views/GuacheraLitros";
export { default as GuacheraReportes } from "./views/GuacheraReportes";
export { default as GuacheraFarmacia } from "./views/GuacheraFarmacia";
export { default as GuacheraStock } from "./views/GuacheraStock";
