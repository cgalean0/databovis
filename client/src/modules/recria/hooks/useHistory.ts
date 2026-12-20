import { useCallback, useEffect, useState } from "react";
import {
  describeError,
  listDietChanges,
  listPenMoves,
  listReadings,
} from "../adapters/recriaApi.ts";
import type { DietChange, PenMove, Reading } from "../domain/types.ts";

/** Loads a list keyed by id; `reload` refetches without flashing the loading state. */
function useList<T>(id: string, fetcher: (id: string) => Promise<T[]>) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setRows(await fetcher(id));
      setError(null);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, [id, fetcher]);

  useEffect(() => {
    setLoading(true);
    void reload();
  }, [reload]);

  return { rows, loading, error, reload };
}

export const useReadings = (penId: string) => useList<Reading>(penId, listReadings);
export const useDietChanges = (penId: string) => useList<DietChange>(penId, listDietChanges);
export const usePenMoves = (calfId: string) => useList<PenMove>(calfId, listPenMoves);
