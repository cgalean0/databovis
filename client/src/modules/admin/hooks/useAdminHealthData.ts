import { useCallback, useEffect, useState } from "react";

import {
  ApiRequestError,
  getCalf,
  listCalves,
  type CalfResponse,
} from "../../../api/calves";
import { toTernero } from "../../../api/adapters";
import type { Ternero } from "../../../types";

export interface UseAdminHealthDataResult {
  terneros: Ternero[];
  loading: boolean;
  /** Error bloqueante cuando falla la carga inicial de la lista. */
  error: string | null;
  /** Aviso no bloqueante si falla el detalle de alguna baja puntual. */
  warning: string | null;
  reload: () => void;
}

/**
 * Hook de solo lectura para los indicadores de salud y cría (feature 007).
 *
 * `GET /api/v1/calves` trae todos los terneros (`CalfSummary`), pero sin los
 * campos de muerte (`deathAt`, `deathCategory`, `deathDetail`). Por eso pide
 * `GET /api/v1/calves/{id}` únicamente para los `MUERTO` en paralelo.
 */
export function useAdminHealthData(): UseAdminHealthDataResult {
  const [terneros, setTerneros] = useState<Ternero[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setWarning(null);

    void (async () => {
      try {
        const summaries = await listCalves();
        const dead = summaries.filter((calf) => calf.status === "MUERTO");
        const details = await Promise.allSettled(
          dead.map((calf) => getCalf(calf.id))
        );
        if (cancelled) return;

        const detailById = new Map<string, CalfResponse>();
        let failedDetails = 0;
        details.forEach((result, index) => {
          if (result.status === "fulfilled") {
            detailById.set(dead[index].id, result.value);
          } else {
            failedDetails += 1;
          }
        });

        setTerneros(
          summaries.map((summary) =>
            toTernero(detailById.get(summary.id) ?? summary)
          )
        );
        setWarning(
          failedDetails > 0
            ? `No se pudo leer el detalle de ${failedDetails} baja${
                failedDetails === 1 ? "" : "s"
              }; sus datos de muerte pueden faltar en los indicadores.`
            : null
        );
      } catch (err) {
        if (cancelled) return;
        setTerneros([]);
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "No se pudieron cargar los indicadores desde la API."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return { terneros, loading, error, warning, reload };
}
