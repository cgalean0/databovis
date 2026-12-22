import { useMemo, useState } from "react";
import type { Usuario } from "../../../types/ternero";
import { rangoPeriodo, type PeriodoAdmin } from "../../../utils/adminMetrics";
import AdminLoadStatus from "../components/AdminLoadStatus";
import AdminProductionCosts from "../components/AdminProductionCosts";
import PeriodSelector from "../components/PeriodSelector";
import { productionSummary } from "../costoAnimal/domain/productionSummary";
import { useAnimalCosts } from "../costoAnimal/hooks/useAnimalCosts";
import AnimalCostsView from "../costoAnimal/views/AnimalCostsView";
import CostSettingsView from "../costos/views/CostSettingsView";

type CostsTab = "produccion" | "animales" | "precios";
const TABS: { id: CostsTab; label: string }[] = [
  { id: "produccion", label: "Producción" },
  { id: "animales", label: "Por animal" },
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
      <div role="group" aria-label="Sección de costos" className="flex gap-4 border-b border-border sm:gap-5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`tap-target -mb-px whitespace-nowrap border-b-2 px-1 pb-2.5 pt-1 text-sm font-semibold sm:text-base transition-colors ${
              tab === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "produccion" && <ProductionCosts periodo={periodo} setPeriodo={setPeriodo} />}
      {tab === "animales" && <AnimalCostsView periodo={periodo} setPeriodo={setPeriodo} />}
      {tab === "precios" && <CostSettingsView currentUser={currentUser} />}
    </div>
  );
}

/**
 * Mounted only while its tab is open, so the calf data is read only when it is looked at.
 * Computed with the cost of each animal and the 025 prices (026, D-12).
 */
function ProductionCosts({ periodo, setPeriodo }: { periodo: PeriodoAdmin; setPeriodo: (periodo: PeriodoAdmin) => void }) {
  const { records, failed, now, costs, loading, error, reload } = useAnimalCosts();
  const summary = useMemo(() => {
    if (now === null) return null;
    const { desde, hasta } = rangoPeriodo(periodo, new Date(now));
    return productionSummary(
      records.map((r) => ({ cost: costs.get(r.id) ?? null, guacheraExitedAt: r.guacheraExitedAt })),
      { from: desde.getTime(), to: hasta.getTime() },
    );
  }, [records, costs, now, periodo]);
  return (
    <div className="space-y-6">
      <PeriodSelector periodo={periodo} setPeriodo={setPeriodo} />
      <AdminLoadStatus loading={loading} error={error} warning={failed ? `No se pudieron leer ${failed} animales; no se cuentan.` : null} reload={reload} />
      {!loading && !error && summary && <AdminProductionCosts summary={summary} />}
    </div>
  );
}
