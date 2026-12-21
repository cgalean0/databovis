import { CONSUMO_HEMBRAS, CONSUMO_MACHOS } from "../../../../utils/consumption.ts";
import type { Sexo } from "../../../../types/ternero.ts";

/** Males drink from shared buckets; the table gives the liters of a group (LOOSE_GROUP_SIZE in Guachera's milk order). */
const MALES_PER_GROUP = 12;

/**
 * D-02: liters a calf drinks per day in its `week` of Guachera (1-based), from
 * the standard table (P-03, without the vet's delays: DT-01). Past the table it
 * is weaned and drinks none.
 */
export function milkLitersPerDay(sex: Sexo, week: number): number {
  if (sex === "H") return CONSUMO_HEMBRAS[week]?.porDia ?? 0;
  return (CONSUMO_MACHOS[week]?.porDia ?? 0) / MALES_PER_GROUP;
}
