import { AlertTriangle, RotateCcw } from "lucide-react";

import type { PeriodoAdmin } from "../../../utils/adminMetrics";
import { useAdminHealthData } from "../hooks/useAdminHealthData";
import AdminHealthGeneral from "./AdminHealthGeneral";
import AdminHealthStages from "./AdminHealthStages";
import AdminProductionCosts from "./AdminProductionCosts";

export default function AdminHealthPanel({
  periodo,
  setPeriodo,
}: {
  periodo: PeriodoAdmin;
  setPeriodo: (periodo: PeriodoAdmin) => void;
}) {
  const { terneros, registros, loading, error, warning, reload } = useAdminHealthData();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {(["mensual", "6-meses", "anual"] as const).map((opcion) => (
          <button
            key={opcion}
            type="button"
            onClick={() => setPeriodo(opcion)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              periodo === opcion
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {opcion === "mensual" ? "Mensual" : opcion === "6-meses" ? "6 Meses" : "Anual"}
          </button>
        ))}
      </div>

      {loading && (
        <div className="bg-card border border-border rounded-xl p-6 text-sm text-muted-foreground">
          Cargando indicadores desde la API…
        </div>
      )}

      {error && (
        <div role="alert" aria-live="assertive" className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-800">
          <AlertTriangle size={17} className="mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1.5 text-xs font-semibold"
          >
            <RotateCcw size={13} /> Reintentar
          </button>
        </div>
      )}

      {warning && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
          {warning}
        </div>
      )}

      {!loading && !error && (
        <>
          <AdminHealthGeneral terneros={terneros} periodo={periodo} />
          <AdminHealthStages terneros={terneros} periodo={periodo} />
          <AdminProductionCosts registros={registros} periodo={periodo} />
        </>
      )}
    </div>
  );
}
