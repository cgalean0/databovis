// Recría module public API (spec 020, E5). Other modules import only this file.
export { default as RecriaVetPanel } from "./views/RecriaVetPanel";
export { default as RecriaOperatorEntry } from "./views/RecriaOperatorEntry";
export { useRecriaArea } from "./hooks/useRecriaArea";
export { dailyGainLabel, validateWeighing, EXIT_DESTINATIONS } from "./domain/rules";
export type { RecriaCalf, ReadyCalf, Weighing, ExitDestinationCode } from "./domain/types";
