// Passive immunity transfer per calf (feature 027 S1). The serum Brix is measured
// by refractometry between 24 and 48 hours of life; the colostrum Brix is the one
// the partero recorded at birth. Pure, so it is tested with node --test.

export type ImmunityLevel = "EXCELENTE" | "BUENA" | "REGULAR" | "MALA";

/** Serum Brix scale of the 2020 US consensus on passive transfer, best first. */
export const IMMUNITY_LEVELS: readonly { level: ImmunityLevel; label: string; range: string; min: number }[] = [
  { level: "EXCELENTE", label: "Excelente", range: "≥ 9.4 %", min: 9.4 },
  { level: "BUENA", label: "Buena", range: "8.9 – 9.3 %", min: 8.9 },
  { level: "REGULAR", label: "Regular", range: "8.1 – 8.8 %", min: 8.1 },
  { level: "MALA", label: "Mala", range: "< 8.1 %", min: 0 },
];

export const IMMUNITY_LABEL: Record<ImmunityLevel, string> = Object.fromEntries(
  IMMUNITY_LEVELS.map((l) => [l.level, l.label]),
) as Record<ImmunityLevel, string>;

/** Colostrum at or above this Brix is good quality. */
export const GOOD_COLOSTRUM_BRIX = 22;

export const WINDOW_START_HOURS = 24;
export const WINDOW_END_HOURS = 48;

export function classifySerumBrix(serumBrix: number): ImmunityLevel {
  // Compare in tenths, so 9.4 is not read as 9.3999.
  const tenths = Math.round(serumBrix * 10);
  return IMMUNITY_LEVELS.find((l) => tenths >= Math.round(l.min * 10))?.level ?? "MALA";
}

/** Whole hours from birth to `at`; both are local date-times from the API. */
export function hoursOfLife(birthDateTime: string, at: string | Date): number {
  const end = typeof at === "string" ? new Date(at) : at;
  return Math.floor((end.getTime() - new Date(birthDateTime).getTime()) / 3_600_000);
}

export type MeasurementWindow = "TEMPRANO" | "EN_VENTANA" | "TARDE";

export function measurementWindow(hours: number): MeasurementWindow {
  if (hours < WINDOW_START_HOURS) return "TEMPRANO";
  return hours > WINDOW_END_HOURS ? "TARDE" : "EN_VENTANA";
}

export const WINDOW_LABEL: Record<MeasurementWindow, string> = {
  TEMPRANO: "Antes de las 24 h",
  EN_VENTANA: "Entre 24 y 48 h",
  TARDE: "Después de las 48 h",
};

export type ColostrumQuality = "BUENO" | "BAJO";

export function colostrumQuality(brix: number | null | undefined): ColostrumQuality | null {
  if (brix == null) return null;
  return brix >= GOOD_COLOSTRUM_BRIX ? "BUENO" : "BAJO";
}

export interface ImmunityReading {
  serumBrix: number;
  measuredAt: string;
}

export type ImmunityStatus =
  | { kind: "ESPERAR" }
  | { kind: "A_MEDIR" }
  | { kind: "SIN_MEDICION" }
  | { kind: "MEDIDO"; level: ImmunityLevel; hours: number; window: MeasurementWindow };

/** Where a calf stands: measured, due now (24-48 h), too young, or missed (past 48 h unmeasured). */
export function immunityStatus(
  birthDateTime: string,
  reading: ImmunityReading | undefined,
  now: Date,
): ImmunityStatus {
  if (reading) {
    const hours = hoursOfLife(birthDateTime, reading.measuredAt);
    return { kind: "MEDIDO", level: classifySerumBrix(reading.serumBrix), hours, window: measurementWindow(hours) };
  }
  const window = measurementWindow(hoursOfLife(birthDateTime, now));
  if (window === "TEMPRANO") return { kind: "ESPERAR" };
  return window === "EN_VENTANA" ? { kind: "A_MEDIR" } : { kind: "SIN_MEDICION" };
}

export interface ImmunitySummary {
  byLevel: Record<ImmunityLevel, number>;
  measured: number;
  /** Past 48 h without a measurement. */
  missed: number;
  /** Between 24 and 48 h, waiting for the measurement. */
  due: number;
  /** Calves with poor immunity over the measured ones, one decimal; null when none was measured. */
  failurePercent: number | null;
}

export function summarizeImmunity(
  calves: readonly { id: string; birthDateTime: string }[],
  readings: Readonly<Record<string, ImmunityReading | undefined>>,
  now: Date,
): ImmunitySummary {
  const byLevel: Record<ImmunityLevel, number> = { EXCELENTE: 0, BUENA: 0, REGULAR: 0, MALA: 0 };
  let missed = 0;
  let due = 0;
  for (const calf of calves) {
    const status = immunityStatus(calf.birthDateTime, readings[calf.id], now);
    if (status.kind === "MEDIDO") byLevel[status.level] += 1;
    else if (status.kind === "SIN_MEDICION") missed += 1;
    else if (status.kind === "A_MEDIR") due += 1;
  }
  const measured = byLevel.EXCELENTE + byLevel.BUENA + byLevel.REGULAR + byLevel.MALA;
  const failurePercent = measured === 0 ? null : Math.round((byLevel.MALA / measured) * 1000) / 10;
  return { byLevel, measured, missed, due, failurePercent };
}
