import { useCallback, useEffect, useMemo, useState } from "react";
import { listCalves, type CalfResponse } from "../../../api/calves";
import { toTernero } from "../../../api/adapters";
import type { PesosGuachera, Ternero } from "../../../types";
import { useGuacheraState } from "./useGuacheraState";
import { useTransferQueue } from "./useTransferQueue";
import { useGuacheraPens } from "./useGuacheraPens";
import { applyPenStages } from "../domain/pens.ts";
import { applyWeaning } from "../domain/groupEvents.ts";

// Weights are persisted by the backend at admission; there is no client-side log.
const NO_LOCAL_WEIGHTS: PesosGuachera[] = [];

const byAdmission = (a: { admittedAt?: string | null }, b: { admittedAt?: string | null }) =>
  (a.admittedAt ?? "").localeCompare(b.admittedAt ?? "");

/**
 * Owns the Guachera calf list (R-06): active and exited calves come from the
 * backend, and admissions from the transfer queue (fed by `/ready-for-transfer`,
 * R-08) are upserted here without touching any other area's state.
 */
export function useGuacheraArea(currentUser: { email: string; nombre: string } | null) {
  const [terneros, setTerneros] = useState<Ternero[]>([]);

  const refresh = useCallback(async () => {
    try {
      const [active, exited] = await Promise.all([
        listCalves("EN_GUACHERA"),
        listCalves("EGRESADO_TRANSICION"),
      ]);
      setTerneros(
        [...active.sort(byAdmission), ...exited.sort(byAdmission)].map((c) => toTernero(c)),
      );
    } catch {
      // Keep the current list if the backend is unavailable.
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleAdmitted = useCallback((calf: CalfResponse) => {
    const ternero = toTernero(calf);
    setTerneros((prev) =>
      prev.some((t) => t.id === ternero.id)
        ? prev.map((t) => (t.id === ternero.id ? { ...t, ...ternero } : t))
        : [ternero, ...prev],
    );
  }, []);

  // Spec 024: a calf in a pen is at the pen's stage (CORRAL or TRANSICION); a weaned one is DESLECHADO/A.
  const pens = useGuacheraPens();
  const staged = useMemo(
    () => applyWeaning(applyPenStages(terneros, pens.pens), pens.groupEvents),
    [terneros, pens.pens, pens.groupEvents],
  );

  const state = useGuacheraState({
    serverTerneros: staged,
    setServerTerneros: setTerneros,
    pesosGuachera: NO_LOCAL_WEIGHTS,
    currentUser,
  });
  const transferQueue = useTransferQueue({ onAdmitted: handleAdmitted });

  const malePensInUse = pens.pens.filter((p) => p.kind === "MACHOS" && p.animals > 0).length;

  return {
    terneros,
    setTerneros,
    refresh,
    transferQueue,
    ...state,
    pens,
    // Occupied male pens come from the server once the vet starts grouping.
    corralesOcupados: pens.pens.length > 0 ? malePensInUse : state.corralesOcupados,
  };
}
