/**
 * Peón calf lookup (spec 023 S7): the peón types the last digits of the
 * caravana and the calf is found in the list of their area instead of being
 * picked from the whole list. The sex is not asked: when several calves share
 * the digits, all of them are listed with their sex so the peón picks one.
 */

export interface LookupCalf {
  id: string;
  senasaId: string;
  caravana: string | null;
  sex: string | null;
}

export const MIN_LOOKUP_DIGITS = 3;

export type LookupResult<T extends LookupCalf = LookupCalf> =
  | { kind: "too-short" }
  | { kind: "none"; digits: string }
  | { kind: "one"; digits: string; calf: T }
  | { kind: "many"; digits: string; calves: T[] };

/** Keeps only the digits the peón typed: letters, dashes and spaces are ignored. */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/** Digits of the number painted on the calf: the caravana, or the SENASA id when it has none. */
function idDigits(calf: LookupCalf): string {
  return onlyDigits(calf.caravana?.trim() ? calf.caravana : calf.senasaId);
}

export function lookupCalves<T extends LookupCalf>(calves: readonly T[], typed: string): LookupResult<T> {
  const digits = onlyDigits(typed);
  if (digits.length < MIN_LOOKUP_DIGITS) return { kind: "too-short" };
  const matches = calves.filter((calf) => idDigits(calf).endsWith(digits));
  if (matches.length === 1) return { kind: "one", digits, calf: matches[0] };
  if (matches.length > 1) return { kind: "many", digits, calves: matches };
  return { kind: "none", digits };
}

export function sexLabel(sex: string | null): string {
  return sex === "H" ? "Hembra" : sex === "M" ? "Macho" : "sin sexo cargado";
}

/** Text for the results that need the peón to check what they typed; null otherwise. */
export function lookupMessage(result: LookupResult): string | null {
  return result.kind === "none" ? `No encontramos el ternero …${result.digits} en tu área.` : null;
}
