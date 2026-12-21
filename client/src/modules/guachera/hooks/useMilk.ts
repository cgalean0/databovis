import { useCallback, useEffect, useRef, useState } from "react";
import {
  describeMilkError,
  listFeedingDelays,
  listMilkRecords,
  saveMilkRecord,
  setFeedingDelay,
  type MilkRecord,
  type MilkRecordInput,
  type Toma,
} from "../adapters/milkApi.ts";

/** Today as yyyy-mm-dd on the farm's (browser's) calendar. */
export function localDateIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Per-calf feeding delays kept on the server; a change shows at once and rolls back if the server refuses. */
export function useFeedingDelays(performedBy: string) {
  const [delays, setDelays] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const latest = useRef(delays);
  latest.current = delays;

  const refresh = useCallback(async () => {
    try {
      const list = await listFeedingDelays();
      setDelays(Object.fromEntries(list.filter((d) => d.weeks > 0).map((d) => [d.calfId, d.weeks])));
      setError(null);
    } catch (e) {
      setError(describeMilkError(e));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setDelay = useCallback(
    async (calfId: string, weeks: number): Promise<boolean> => {
      const previous = latest.current[calfId] ?? 0;
      const apply = (value: number) =>
        setDelays((prev) => {
          const next = { ...prev };
          if (value > 0) next[calfId] = value;
          else delete next[calfId];
          return next;
        });
      apply(weeks);
      setSavingId(calfId);
      setError(null);
      try {
        const saved = await setFeedingDelay(calfId, weeks, performedBy);
        apply(saved.weeks);
        return true;
      } catch (e) {
        apply(previous);
        setError(describeMilkError(e));
        return false;
      } finally {
        setSavingId(null);
      }
    },
    [performedBy],
  );

  return { delays, error, savingId, setDelay, refresh, clearError: () => setError(null) };
}

/** What useFeedingDelays returns; panels pass it down so every screen shares one set of delays. */
export type FeedingDelays = ReturnType<typeof useFeedingDelays>;

/** Today's milk records (temperature, hour, Brix per toma) from the server. */
export function useMilkRecords(performedBy: string, date: string = localDateIso()) {
  const [records, setRecords] = useState<Partial<Record<Toma, MilkRecord>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingToma, setSavingToma] = useState<Toma | null>(null);

  const refresh = useCallback(async () => {
    try {
      const list = await listMilkRecords(date);
      setRecords(Object.fromEntries(list.map((r) => [r.toma, r])));
      setError(null);
    } catch (e) {
      setError(describeMilkError(e));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = useCallback(
    async (toma: Toma, input: MilkRecordInput): Promise<boolean> => {
      setSavingToma(toma);
      setError(null);
      try {
        const saved = await saveMilkRecord(date, toma, input, performedBy);
        setRecords((prev) => ({ ...prev, [toma]: saved }));
        return true;
      } catch (e) {
        setError(describeMilkError(e));
        return false;
      } finally {
        setSavingToma(null);
      }
    },
    [date, performedBy],
  );

  return { records, loading, error, savingToma, save, refresh };
}
