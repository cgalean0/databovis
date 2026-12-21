import { useCallback, useEffect, useState } from "react";
import { describePenError, listGroupEvents, listGuacheraPens } from "../adapters/pensApi.ts";
import type { GroupEvent } from "../domain/groupEvents.ts";
import type { GuacheraPen } from "../domain/pens.ts";

/** The guachera pens and group events from the server (spec 024). */
export function useGuacheraPens() {
  const [pens, setPens] = useState<GuacheraPen[]>([]);
  const [groupEvents, setGroupEvents] = useState<GroupEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [p, e] = await Promise.all([listGuacheraPens(), listGroupEvents()]);
      setPens(p);
      setGroupEvents(e);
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

  return { pens, groupEvents, loading, error, refresh };
}
