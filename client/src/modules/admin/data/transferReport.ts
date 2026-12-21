import type { Ternero } from "../../../types/ternero.ts";

/** Figures of the guachera transfer report, computed from real calves only (spec 023 S1). */
export interface TransferReport {
  monthLabel: string;
  inGuachera: number;
  admittedThisMonth: number;
  exitedThisMonth: number;
  /** Average days in guachera of the calves that left this month; null when none left. */
  averageStayDays: number | null;
  /** Admissions of this month by week of the month (days 1–7, 8–14, 15–21, 22–28, 29–31). */
  admissionsByWeek: number[];
  colostrum: { given: number; notGiven: number };
}

const DAY_MS = 24 * 60 * 60 * 1000;

function inMonth(value: string | undefined, now: Date): Date | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() ? date : null;
}

export function transferReport(ingresados: readonly Ternero[], egresados: readonly Ternero[], now: Date = new Date()): TransferReport {
  const all = [...ingresados, ...egresados];
  const admissions = all.map((t) => inMonth(t.fechaIngresoGuachera, now)).filter((d): d is Date => d !== null);
  const admissionsByWeek = [0, 0, 0, 0, 0];
  for (const date of admissions) admissionsByWeek[Math.min(4, Math.floor((date.getDate() - 1) / 7))] += 1;

  const exited = egresados.filter((t) => inMonth(t.fechaEgreso, now) !== null);
  const stays = exited
    .map((t) => (t.fechaIngresoGuachera ? (new Date(t.fechaEgreso!).getTime() - new Date(t.fechaIngresoGuachera).getTime()) / DAY_MS : NaN))
    .filter((days) => Number.isFinite(days) && days >= 0);

  const given = ingresados.filter((t) => t.calostrado).length;
  return {
    monthLabel: now.toLocaleDateString("es-AR", { month: "long", year: "numeric" }),
    inGuachera: ingresados.length,
    admittedThisMonth: admissions.length,
    exitedThisMonth: exited.length,
    averageStayDays: stays.length === 0 ? null : Math.round(stays.reduce((sum, d) => sum + d, 0) / stays.length),
    admissionsByWeek,
    colostrum: { given, notGiven: ingresados.length - given },
  };
}
