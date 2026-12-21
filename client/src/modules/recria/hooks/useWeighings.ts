import { useCallback, useEffect, useState } from "react";
import { describeError, listWeighings } from "../adapters/recriaApi.ts";
import type { Weighing } from "../domain/types.ts";

/** Weighing history of one calf (ascending, with the server-computed daily gain). */
export function useWeighings(calfId: string) {
  const [weighings, setWeighings] = useState<Weighing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setWeighings(await listWeighings(calfId));
      setError(null);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, [calfId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listWeighings(calfId)
      .then((rows) => {
        if (cancelled) return;
        setWeighings(rows);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(describeError(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [calfId]);

  return { weighings, loading, error, reload };
}
