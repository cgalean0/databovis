import { useCallback, useEffect, useState } from "react";
import { describeError, listReadyToAdmit, listRecriaCalves } from "../adapters/recriaApi.ts";
import type { ReadyCalf, RecriaCalf } from "../domain/types.ts";

/**
 * Owns the Recría calf state (R-06): the calves inside recría and the ones
 * waiting in guachera to be admitted. It never touches another area's state;
 * the handoff comes from the server (`/ready-to-admit`).
 */
export function useRecriaArea() {
  const [animals, setAnimals] = useState<RecriaCalf[]>([]);
  const [ready, setReady] = useState<ReadyCalf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [inRecria, waiting] = await Promise.all([listRecriaCalves(), listReadyToAdmit()]);
      setAnimals(inRecria);
      setReady(waiting);
      setError(null);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { animals, ready, loading, error, refresh };
}
