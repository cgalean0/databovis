import { formatMoney } from "../../costos/views/presenters.ts";

// Formats shared by the Por animal tab (spec 026). Tested with node --test.

export type SexFilter = "TODOS" | "H" | "M";

/** "Incompleto" for a missing amount (D-07). */
export function formatAmount(value: number | null | undefined): string {
  if (value === undefined) return "—";
  return value === null ? "Incompleto" : formatMoney(value);
}

const MONTH = new Intl.DateTimeFormat("es-AR", { month: "short", year: "numeric", timeZone: "UTC" });
/** "2026-11" → "nov 2026". */
export const formatMonth = (month: string) => MONTH.format(new Date(`${month}-01T00:00:00Z`)).replace(".", "");
