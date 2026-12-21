import type { IsoDate } from "../../costos/domain/types.ts";

// Stages of one animal from its dates (spec 026, D-01, R-01). Times are epoch
// ms; the farm is in Argentina (UTC-3 all year), so the server dates without a
// zone and the calendar day of each moment are read in that offset.

export const DAY_MS = 86_400_000;
const FARM_OFFSET_MS = -3 * 3_600_000;

/** Epoch ms of a server date; one without a zone is farm time. NaN when unreadable. */
export function toMs(text: string): number {
  return Date.parse(/(?:Z|[+-]\d\d:\d\d)$/i.test(text) ? text : `${text}-03:00`);
}

/** Farm calendar day of a moment. */
export function isoDateOf(ms: number): IsoDate {
  return new Date(ms + FARM_OFFSET_MS).toISOString().slice(0, 10);
}

/** Next farm midnight after `ms`. */
export function nextMidnight(ms: number): number {
  const local = ms + FARM_OFFSET_MS;
  return Math.floor(local / DAY_MS) * DAY_MS + DAY_MS - FARM_OFFSET_MS;
}

export type Stage = "PREPARTO" | "GUACHERA" | "RECRIA";
/** next: entered the following stage; exit: left Recría; today: still there. */
export type StageEnd = "next" | "death" | "exit" | "today";

export interface StageSpan {
  stage: Stage;
  start: number;
  end: number;
  endedBy: StageEnd;
}

export interface CalfDates {
  birth: string;
  /** Guachera intake. */
  admittedAt: string | null;
  recriaAdmittedAt: string | null;
  recriaExitedAt: string | null;
  deathAt: string | null;
}

const parse = (text: string | null): number | null => (text == null ? null : toMs(text));

/**
 * D-01: Preparto from birth to the Guachera intake; Guachera (with Transición)
 * to the Recría intake; Recría to its exit. The death or today closes the last
 * one. Null when the dates are missing out of order or unreadable (D-07).
 */
export function stagesOf(dates: CalfDates, now: number): StageSpan[] | null {
  const starts: [Stage, number | null][] = [
    ["PREPARTO", parse(dates.birth)],
    ["GUACHERA", parse(dates.admittedAt)],
    ["RECRIA", parse(dates.recriaAdmittedAt)],
  ];
  const reached = starts.filter((s): s is [Stage, number] => s[1] !== null);
  if (reached.some(([, at]) => Number.isNaN(at))) return null;
  if (reached.length === 0 || reached.some(([stage], i) => stage !== starts[i][0])) return null;
  if (reached.some(([, at], i) => i > 0 && at < reached[i - 1][1])) return null;

  const exit = dates.recriaAdmittedAt ? parse(dates.recriaExitedAt) : dates.recriaExitedAt ? NaN : null;
  const death = parse(dates.deathAt);
  const lastStart = reached[reached.length - 1][1];
  const [end, endedBy]: [number, StageEnd] = exit !== null ? [exit, "exit"] : death !== null ? [death, "death"] : [now, "today"];
  if (Number.isNaN(end) || end < lastStart) return null;

  return reached.map(([stage, start], i) =>
    i < reached.length - 1 ? { stage, start, end: reached[i + 1][1], endedBy: "next" } : { stage, start, end, endedBy },
  );
}
