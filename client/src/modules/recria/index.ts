// Recría module public API (spec 020, E5). Other modules import only this file.
export { default as RecriaVetPanel } from "./views/RecriaVetPanel";
export { default as RecriaOperatorEntry } from "./views/RecriaOperatorEntry";
export { useRecriaArea } from "./hooks/useRecriaArea";
export { dailyGainLabel, validateWeighing, EXIT_DESTINATIONS } from "./domain/rules";
// Diet list for the admin cost settings (spec 025, T17) and the readings of the cost per animal (spec 026, T11).
export { listDiets, listPens, listDietChanges, listPenMoves, listWeighings } from "./adapters/recriaApi";
export type { Diet, DietChange, Pen, PenMove, RecriaCalf, ReadyCalf, Weighing, ExitDestinationCode } from "./domain/types";
