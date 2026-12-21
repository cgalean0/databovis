import { useCallback, useEffect, useState } from "react";
import {
  describePenError,
  listGroupEvents,
  listGuacheraPens,
  listReturns,
  type GuacheraReturn,
} from "../adapters/pensApi.ts";
import type { GroupEvent } from "../domain/groupEvents.ts";
import type { GuacheraPen } from "../domain/pens.ts";

/** The guachera pens, group events and calves returned by recría, from the server (spec 024). */
export function useGuacheraPens() {
  const [pens, setPens] = useState<GuacheraPen[]>([]);
  const [groupEvents, setGroupEvents] = useState<GroupEvent[]>([]);
  const [returns, setReturns] = useState<GuacheraReturn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [p, e, r] = await Promise.all([listGuacheraPens(), listGroupEvents(), listReturns()]);
      setPens(p);
      setGroupEvents(e);
      setReturns(r);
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

  return { pens, groupEvents, returns, loading, error, refresh };
}
