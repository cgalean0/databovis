import { useCallback, useEffect, useState } from "react";

import {
  ApiRequestError,
  getCalf,
  listCalves,
  type CalfSummary,
  type CalfResponse,
} from "../../../api/calves";
import { completarRegistros, type Completado } from "../data/adminRecords";
import { toTernero } from "../../../api/adapters";
import type { Ternero } from "../../../types";

type Registro = (CalfSummary | CalfResponse) & { recriaAdmittedAt?: Completado["recriaAdmittedAt"] };

export interface UseAdminHealthDataResult {
  terneros: Ternero[];
  registros: Registro[];
  loading: boolean;
  /** Error bloqueante cuando falla la carga inicial de la lista. */
  error: string | null;
  /** Aviso no bloqueante si falla el detalle de alguna baja o egreso. */
  warning: string | null;
  reload: () => void;
}

/** Una sola lectura para salud (007) y costos (008). */
export function useAdminHealthData(): UseAdminHealthDataResult {
  const [registros, setRegistros] = useState<Registro[]>([]);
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
        const datos = await completarRegistros(summaries, getCalf, () => cancelled);
        if (cancelled) return;

        setRegistros(datos);
        const faltantes = datos.filter(r =>
          (r.status === "MUERTO" && !r.deathAt) ||
          (r.status === "EGRESADO_TRANSICION" && !r.exitedAt) ||
          ((r.status === "EN_RECRIA" || r.status === "EGRESADO_RECRIA") && !r.recriaAdmittedAt)
        );
        setWarning(faltantes.length
          ? "Faltan fechas de baja, egreso o ingreso a Recría. Los indicadores pueden estar incompletos."
          : null);
      } catch (err) {
        if (cancelled) return;
        setRegistros([]);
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

  const terneros = registros.map((r) => ({ ...toTernero(r), fechaIngresoRecria: r.recriaAdmittedAt }));
  return { registros, terneros, loading, error, warning, reload };
}
