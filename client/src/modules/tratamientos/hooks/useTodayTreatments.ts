import { useCallback, useEffect, useRef, useState } from "react";
import { syncTreatments } from "../../../hooks/useClinicalLocalStore.ts";
import { describeTodayError, listToday, markDoseGiven } from "../adapters/todayApi.ts";
import { sortToday, type TodayArea, type TodayDose } from "../domain/today.ts";

/** Today's pending doses of an area, with optimistic "given" marking. */
export function useTodayTreatments(area: TodayArea, performedBy: string) {
  const [items, setItems] = useState<TodayDose[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastGiven, setLastGiven] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      // Old browser treatments reach the server first, so their doses are listed too.
      if (area !== "PREPARTO") await syncTreatments(area);
      const data = await listToday(area);
      if (!alive.current) return;
      setItems(sortToday(data));
      setError(null);
    } catch (e) {
      if (alive.current) setError(describeTodayError(e));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [area]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const markGiven = useCallback(
    async (dose: TodayDose) => {
      setActionError(null);
      setLastGiven(null);
      setSavingIds((ids) => [...ids, dose.doseId]);
      // Optimistic: the dose leaves the list at once and comes back if the server refuses.
      setItems((prev) => prev.filter((d) => d.doseId !== dose.doseId));
      try {
        await markDoseGiven(dose.doseId, performedBy);
        if (alive.current) setLastGiven(dose.doseId);
      } catch (e) {
        if (!alive.current) return;
        setItems((prev) => sortToday([...prev, dose]));
        setActionError(describeTodayError(e));
      } finally {
        if (alive.current) setSavingIds((ids) => ids.filter((id) => id !== dose.doseId));
      }
    },
    [performedBy],
  );

  return { items, loading, error, savingIds, actionError, lastGiven, refresh, markGiven };
}
