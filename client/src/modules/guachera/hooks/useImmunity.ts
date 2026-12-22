import { useCallback, useEffect, useState } from "react";
import {
  describeImmunityError,
  listImmunityRecords,
  saveImmunityRecord,
  type ImmunityRecord,
} from "../adapters/immunityApi";

/** Immunity records of every calf, keyed by calf id (feature 027). */
export function useImmunity(performedBy: string) {
  const [records, setRecords] = useState<Record<string, ImmunityRecord>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const list = await listImmunityRecords();
      setRecords(Object.fromEntries(list.map((r) => [r.calfId, r])));
      setError(null);
    } catch (e) {
      setError(describeImmunityError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Resolves true once saved; false keeps the dialog open with the error. */
  const save = useCallback(
    async (calfId: string, serumBrix: number, measuredAt: string): Promise<boolean> => {
      setSavingId(calfId);
      setError(null);
      try {
        const saved = await saveImmunityRecord(calfId, serumBrix, measuredAt, performedBy);
        setRecords((prev) => ({ ...prev, [calfId]: saved }));
        return true;
      } catch (e) {
        setError(describeImmunityError(e));
        return false;
      } finally {
        setSavingId(null);
      }
    },
    [performedBy],
  );

  return { records, loading, error, savingId, save, refresh, clearError: () => setError(null) };
}

/** What useImmunity returns; the panel passes it down so every screen shares one set of records. */
export type Immunity = ReturnType<typeof useImmunity>;
