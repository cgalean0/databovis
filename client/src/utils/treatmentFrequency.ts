// Frequencies a treatment drug can have, as the server accepts them (module `treatments`).

export const SINGLE_DOSE = "Dosis única";

export const TREATMENT_FREQUENCIES = [SINGLE_DOSE, "c/8h", "c/12h", "c/24h", "c/48h", "c/72h"] as const;

export const FREQUENCY_ERROR = "La frecuencia no es válida.";
export const DURATION_ERROR = "La duración debe ser de al menos 1 día.";

const EVERY_N_HOURS = /^c\/(\d{1,3})h$/;

/** Legacy records stored the single dose in lowercase; the server expects "Dosis única". */
export function normalizeFrequency(value: string): string {
  const trimmed = value.trim();
  return trimmed.toLowerCase() === SINGLE_DOSE.toLowerCase() ? SINGLE_DOSE : trimmed;
}

/** Returns the server message when the frequency is not "Dosis única" or "c/Nh" with N in 1..168. */
export function validateFrequency(value: string): string | null {
  const normalized = normalizeFrequency(value);
  if (normalized === SINGLE_DOSE) return null;
  const match = EVERY_N_HOURS.exec(normalized);
  if (!match) return FREQUENCY_ERROR;
  const hours = Number(match[1]);
  return hours >= 1 && hours <= 168 ? null : FREQUENCY_ERROR;
}

export function validateDurationDays(days: number): string | null {
  return Number.isInteger(days) && days >= 1 ? null : DURATION_ERROR;
}

/** Select options for a frequency; a value outside the list (old protocols) stays visible as an extra option. */
export function frequencyOptions(current: string): string[] {
  const options: string[] = [...TREATMENT_FREQUENCIES];
  const value = current.trim();
  if (value && !options.includes(value)) options.push(value);
  return options;
}
