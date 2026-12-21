import { useCallback, useEffect, useState } from "react";
import { describePenError, listGuacheraPens } from "../adapters/pensApi.ts";
import type { GuacheraPen } from "../domain/pens.ts";

/** The guachera pens from the server (spec 024). */
export function useGuacheraPens() {
  const [pens, setPens] = useState<GuacheraPen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setPens(await listGuacheraPens());
      setError(null);
    } catch (e) {
      setError(describePenError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { pens, loading, error, refresh };
}
