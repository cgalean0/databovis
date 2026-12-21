import type { PeriodoAdmin } from "../../../utils/adminMetrics";
import { useAdminHealthData } from "../hooks/useAdminHealthData";
import AdminHealthGeneral from "./AdminHealthGeneral";
import AdminHealthStages from "./AdminHealthStages";
import AdminLoadStatus from "./AdminLoadStatus";
import PeriodSelector from "./PeriodSelector";

/** Health figures of the general dashboard. The production cost moved to the Costos section. */
export default function AdminHealthPanel({
  periodo,
  setPeriodo,
}: {
  periodo: PeriodoAdmin;
  setPeriodo: (periodo: PeriodoAdmin) => void;
}) {
  const { terneros, loading, error, warning, reload } = useAdminHealthData();

  return (
    <div className="space-y-6">
      <PeriodSelector periodo={periodo} setPeriodo={setPeriodo} />
      <AdminLoadStatus loading={loading} error={error} warning={warning} reload={reload} />
      {!loading && !error && (
        <>
          <AdminHealthGeneral terneros={terneros} periodo={periodo} />
          <AdminHealthStages terneros={terneros} periodo={periodo} />
        </>
      )}
    </div>
  );
}
