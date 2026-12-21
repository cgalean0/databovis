import { toMs } from "./timeline.ts";

// Recría diet of each moment (spec 026, D-02, AC-04): the pen the animal was in
// and the diet that pen had then. The loader resolves pen ids to numbers and
// diet names to the price list ids; a name without a price list is null.

export interface PenMoveInput {
  at: string;
  penNumber: number;
}

export interface DietChangeInput {
  at: string;
  dietId: string | null;
  kg: number;
}

export interface FeedingSpan {
  start: number;
  end: number;
  dietId: string | null;
  kg: number;
}

const byTime = <T extends { at: string }>(items: readonly T[]) =>
  items.map((item) => ({ ...item, ms: toMs(item.at) })).sort((a, b) => a.ms - b.ms);

/** Last item that started at `ms` or before. */
const lastAt = <T extends { ms: number }>(items: readonly T[], ms: number): T | null =>
  items.filter((item) => item.ms <= ms).at(-1) ?? null;

/** Feeding of [start, end); the time without a pen or without a diet is reported apart, never priced as zero. */
export function feedingSpans(
  moves: readonly PenMoveInput[],
  changesByPen: Readonly<Record<number, readonly DietChangeInput[]>>,
  start: number,
  end: number,
): { spans: FeedingSpan[]; uncoveredMs: number } {
  const sortedMoves = byTime(moves);
  const changes = new Map(Object.entries(changesByPen).map(([pen, list]) => [Number(pen), byTime(list)]));
  const cuts = [...sortedMoves.map((m) => m.ms), ...[...changes.values()].flat().map((c) => c.ms)].filter((ms) => ms > start && ms < end);
  const points = [...new Set([start, ...cuts, end])].sort((a, b) => a - b);

  const spans: FeedingSpan[] = [];
  let uncoveredMs = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [from, to] = [points[i], points[i + 1]];
    const pen = lastAt(sortedMoves, from);
    const diet = pen ? lastAt(changes.get(pen.penNumber) ?? [], from) : null;
    if (!diet) {
      uncoveredMs += to - from;
      continue;
    }
    const previous = spans.at(-1);
    if (previous && previous.end === from && previous.dietId === diet.dietId && previous.kg === diet.kg) previous.end = to;
    else spans.push({ start: from, end: to, dietId: diet.dietId, kg: diet.kg });
  }
  return { spans, uncoveredMs };
}
