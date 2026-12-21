import { useCallback, useEffect, useState } from "react";
import { listCalves } from "../../../api/calves";
import { toTernero } from "../../../api/adapters";
import type { Ternero } from "../../../types";

const byBirth = (a: { birthDateTime: string }, b: { birthDateTime: string }) =>
  a.birthDateTime.localeCompare(b.birthDateTime);

/**
 * Owns the Pre-parto calf list (R-06). It loads the calves still in Pre-parto
 * and, read-only, the ones already admitted to Guachera, so a partero keeps
 * seeing the outcome of the handoff (R-08) without sharing state with Guachera.
 */
export function usePrePartoArea() {
  const [terneros, setTerneros] = useState<Ternero[]>([]);
  const [pendingTerneros, setPendingTerneros] = useState<Ternero[]>([]);
  const [selected, setSelected] = useState<Ternero | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [inPreparto, admitted] = await Promise.all([
        listCalves("EN_PREPARTO"),
        listCalves("EN_GUACHERA"),
      ]);
      setTerneros(
        [...inPreparto.sort(byBirth), ...admitted].map((c) => toTernero(c)),
      );
    } catch {
      // Keep the current list if the backend is unavailable.
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    terneros,
    setTerneros,
    pendingTerneros,
    setPendingTerneros,
    selected,
    setSelected,
    refresh,
  };
}
