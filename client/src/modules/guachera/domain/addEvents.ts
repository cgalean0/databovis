import { MAX_DELAY_WEEKS } from "./milkOrder.ts";

/** What "Agregar evento" offers on an animal; the delay moved here from Leche (feature 026 S6). */
export type AddEventKind = "tratamiento" | "pesaje" | "evaluacion" | "atraso" | "inmunidad";

export const ADD_EVENT_OPTIONS: readonly { kind: AddEventKind; label: string }[] = [
  { kind: "tratamiento", label: "Tratamiento / Protocolo" },
  { kind: "pesaje", label: "Pesaje" },
  { kind: "evaluacion", label: "Evaluación" },
  { kind: "atraso", label: "Atraso de alimentación" },
  { kind: "inmunidad", label: "Inmunidad (refractometría)" },
];

export function delayLabel(weeks: number): string {
  return weeks === 0 ? "Sin atraso" : weeks === 1 ? "1 semana" : `${weeks} semanas`;
}

/** Feeding delay choices: none to MAX_DELAY_WEEKS weeks. */
export const DELAY_OPTIONS: readonly { weeks: number; label: string }[] = Array.from(
  { length: MAX_DELAY_WEEKS + 1 },
  (_, weeks) => ({ weeks, label: delayLabel(weeks) }),
);
