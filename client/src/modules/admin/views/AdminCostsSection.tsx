import { useState } from "react";
import type { Usuario } from "../../../types/ternero";
import type { PeriodoAdmin } from "../../../utils/adminMetrics";
import AdminLoadStatus from "../components/AdminLoadStatus";
import AdminProductionCosts from "../components/AdminProductionCosts";
import PeriodSelector from "../components/PeriodSelector";
import CostSettingsView from "../costos/views/CostSettingsView";
import { useAdminHealthData } from "../hooks/useAdminHealthData";

type CostsTab = "produccion" | "precios";
const TABS: { id: CostsTab; label: string }[] = [
  { id: "produccion", label: "Costo de producción" },
  { id: "precios", label: "Precios" },
];

/**
 * Admin › Costos. Its own section, apart from the general dashboard, because
 * the costs will grow with the cost per animal and per heifer (spec 026).
 */
export default function AdminCostsSection({
  currentUser,
  periodo,
  setPeriodo,
}: {
  currentUser: Pick<Usuario, "email" | "nombre" | "rol">;
  periodo: PeriodoAdmin;
  setPeriodo: (periodo: PeriodoAdmin) => void;
}) {
  const [tab, setTab] = useState<CostsTab>("produccion");

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* The admin header is hidden on phones, so the section names itself there. */}
      <h1 className="font-serif text-xl text-foreground md:hidden">Costos</h1>
      {/* Underlined, so these section tabs read as a level above the pill tabs inside Precios. */}
      <div role="group" aria-label="Sección de costos" className="flex gap-5 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`tap-target -mb-px whitespace-nowrap border-b-2 px-1 pb-2.5 pt-1 text-base font-semibold transition-colors ${
              tab === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "produccion" ? <ProductionCosts periodo={periodo} setPeriodo={setPeriodo} /> : <CostSettingsView currentUser={currentUser} />}
    </div>
  );
}

/** Mounted only while its tab is open, so the calf data is read only when it is looked at. */
function ProductionCosts({ periodo, setPeriodo }: { periodo: PeriodoAdmin; setPeriodo: (periodo: PeriodoAdmin) => void }) {
  const { registros, loading, error, warning, reload } = useAdminHealthData();
  return (
    <div className="space-y-6">
      <PeriodSelector periodo={periodo} setPeriodo={setPeriodo} />
      <AdminLoadStatus loading={loading} error={error} warning={warning} reload={reload} />
      {!loading && !error && <AdminProductionCosts registros={registros} periodo={periodo} />}
    </div>
  );
}
