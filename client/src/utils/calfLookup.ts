/**
 * Peón calf lookup (spec 023 S7): the peón types the last digits of the
 * caravana and says whether it is a male or a female; the calf is found in
 * the list of their area instead of being picked from the whole list.
 */

export type CalfSex = "M" | "H";

export interface LookupCalf {
  id: string;
  senasaId: string;
  caravana: string | null;
  sex: string | null;
}

export const MIN_LOOKUP_DIGITS = 3;

export type LookupResult<T extends LookupCalf = LookupCalf> =
  | { kind: "too-short" }
  | { kind: "need-sex" }
  | { kind: "none"; digits: string }
  | { kind: "one"; digits: string; calf: T }
  | { kind: "many"; digits: string; calves: T[] }
  | { kind: "sex-mismatch"; digits: string; calves: T[] };

/** Keeps only the digits the peón typed: letters, dashes and spaces are ignored. */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/** Digits of the number painted on the calf: the caravana, or the SENASA id when it has none. */
function idDigits(calf: LookupCalf): string {
  return onlyDigits(calf.caravana?.trim() ? calf.caravana : calf.senasaId);
}

export function lookupCalves<T extends LookupCalf>(calves: readonly T[], typed: string, sex: CalfSex | null): LookupResult<T> {
  const digits = onlyDigits(typed);
  if (digits.length < MIN_LOOKUP_DIGITS) return { kind: "too-short" };
  if (!sex) return { kind: "need-sex" };
  const byDigits = calves.filter((calf) => idDigits(calf).endsWith(digits));
  const matches = byDigits.filter((calf) => calf.sex === sex);
  if (matches.length === 1) return { kind: "one", digits, calf: matches[0] };
  if (matches.length > 1) return { kind: "many", digits, calves: matches };
  if (byDigits.length > 0) return { kind: "sex-mismatch", digits, calves: byDigits };
  return { kind: "none", digits };
}

export function sexLabel(sex: string | null): string {
  return sex === "H" ? "Hembra" : sex === "M" ? "Macho" : "sin sexo cargado";
}

/** Text for the results that need the peón to check what they typed; null otherwise. */
export function lookupMessage(result: LookupResult): string | null {
  switch (result.kind) {
    case "none":
      return `No encontramos el ternero …${result.digits} en tu área.`;
    case "sex-mismatch": {
      const sexes = [...new Set(result.calves.map((calf) => sexLabel(calf.sex)))];
      return `El ternero …${result.digits} figura como ${sexes.join(" o ")}. Revisá el sexo.`;
    }
    default:
      return null;
  }
}
