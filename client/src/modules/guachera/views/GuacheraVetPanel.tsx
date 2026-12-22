import { useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  ChevronRight,
  Clock,
  Cross,
  Download,
  Fence,
  FileText,
  Heart,
  Home,
  Pill,
  Siren,
  type LucideIcon,
} from "lucide-react";
import type { Usuario } from "../../../types";
import VetLayout, { type VetNavItem } from "../../../app/components/VetLayout";
import DeathFormModal from "../../../app/components/DeathFormModal";
import { useDeathRegistration } from "../../../hooks/useDeathRegistration";
import { AlertInbox, useOpenAlerts } from "../../alertas";
import { ClinicaView } from "../../clinica";
import { VetPharmacyOrders } from "../../farmacia";
import { TodayTreatmentsCard, TodayTreatmentsView } from "../../tratamientos";
import { useGuacheraArea } from "../hooks/useGuacheraArea";
import HistorialClinico from "../components/HistorialClinico";
import MilkTemperatureCard from "../components/MilkTemperatureCard";
import { useFeedingDelays } from "../hooks/useMilk";
import { useImmunity } from "../hooks/useImmunity";
import { computeMilkOrder } from "../domain/milkOrder";
import type { ZoneId } from "../domain/distribution";
import GuacheraOverview from "./GuacheraOverview";
import MilkOrderCards from "../components/MilkOrderCards";
import GuacheraReportes from "./GuacheraReportes";
import GuacheraDashboard from "./GuacheraDashboard";
import GuacheraPens from "./GuacheraPens";
import GuacheraZoneTreatments from "./GuacheraZoneTreatments";

type GuacheraSection =
  | "guachera"
  | "corrales"
  | "historial-clinico"
  | "clinica"
  | "zona"
  | "exportar"
  | "alertas-peones"
  | "reportes"
  | "farmacia"
  | "tablero";
type GuacheraView = "litros" | "exportar" | "panel" | "gestion-etapas";

const BOTTOM_ITEMS: string[] = ["alertas-peones", "guachera", "historial-clinico", "clinica", "corrales"];

interface ComingSoonProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

function ComingSoon({ icon: Icon, title, description }: ComingSoonProps) {
  return (
    <div className="max-w-2xl mx-auto text-center py-16">
      <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-5">
        <Icon size={28} className="text-muted-foreground" aria-hidden="true" />
      </div>
      <h2 className="font-serif text-2xl text-foreground mb-2 text-balance">{title}</h2>
      <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">{description}</p>
      <div className="mt-6 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-700">
        <Clock size={12} aria-hidden="true" /> Próximamente
      </div>
    </div>
  );
}

interface GuacheraVetPanelProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
  /** Area selector provided by the vet shell when the vet has several areas. */
  areaSelector?: ReactNode;
}

/** Vet panel of the Guachera area: overview, transfer queue, pens, clinic, milk, exports and pharmacy. */
export default function GuacheraVetPanel({
  currentUser,
  onSwitchUser,
  areaSelector,
}: GuacheraVetPanelProps) {
  const [section, setSection] = useState<GuacheraSection>("guachera");
  // Calf opened from an alert's "Ir al animal"; plain navigation clears it.
  const [focusCalfId, setFocusCalfId] = useState<string | null>(null);
  // The overview still asks to switch views; the panel shows the overview for all of them.
  const [, setView] = useState<GuacheraView>("panel");
  const [overviewView, setOverviewView] = useState<"etapa" | "semana">("etapa");
  // Distribution card opened from the overview (feature 026 S1).
  const [zone, setZone] = useState<ZoneId>("JAULAS");

  const area = useGuacheraArea(currentUser);
  const { ingresados, refresh } = area;
  // One milk order feeds the Leche section and the overview, so their liters always match.
  const feeding = useFeedingDelays(currentUser.email);
  // Serum Brix per calf (feature 027): the animal detail and the dashboard share it.
  const immunity = useImmunity(currentUser.email);
  const milkOrder = useMemo(
    () => computeMilkOrder({ calves: ingresados, pens: area.pens.pens, delays: feeding.delays }),
    [ingresados, area.pens.pens, feeding.delays],
  );
  const peonAlerts = useOpenAlerts("GUACHERA");
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const death = useDeathRegistration({
    performedBy: currentUser.email,
    onRegistered: refresh,
  });

  const navItems: VetNavItem[] = [
    { id: "alertas-peones", label: "Alertas", icon: Siren, count: peonAlerts.alerts.length },
    { id: "guachera", label: "Guachera", icon: Home, count: ingresados.length },
    { id: "corrales", label: "Corrales", icon: Fence, count: area.pens.pens.length },
    { id: "historial-clinico", label: "Animales", icon: Heart },
    { id: "clinica", label: "Clínica", icon: Cross },
    { id: "farmacia", label: "Farmacia", icon: Pill },
    { id: "exportar", label: "Exportar datos", icon: Download },
    { id: "reportes", label: "Reportes", icon: FileText, coming: true },
  ];

  const sidebarSummary = (
    <>
      <p className="font-mono text-[11px] tracking-widest text-white/30 uppercase mb-2 px-1">
        Próximos Ingresos
      </p>
      <div className="flex items-center justify-between px-1">
        <span className="text-xs text-white/50">Ya en guachera</span>
        <span className="text-sm font-bold text-blue-400 font-mono">{ingresados.length}</span>
      </div>
    </>
  );

  return (
    <>
      <VetLayout
        menuLabel="veterinaria"
        panelTitle="Panel Veterinario"
        userName={currentUser.nombre}
        navItems={navItems}
        bottomItemIds={BOTTOM_ITEMS}
        activeId={section === "zona" ? "guachera" : section}
        onSelect={(id) => {
          setAlertMessage(null);
          setFocusCalfId(null);
          setSection(id as GuacheraSection);
        }}
        onSwitchUser={onSwitchUser}
        areaSelector={areaSelector}
        sidebarSummary={sidebarSummary}
        fullBleed={section === "historial-clinico"}
      >
        {section === "historial-clinico" ? (
          <HistorialClinico
            initialDetailId={focusCalfId}
            userNombre={currentUser.nombre}
            ingresadosTerneros={area.guacheraHistorico}
            exitReadiness={area.exitReadiness}
            exitReadinessLoading={area.exitReadinessLoading}
            exitReadinessError={area.exitReadinessError}
            exitingId={area.exitingId}
            exitError={area.exitError}
            onExit={area.exitCalf}
            clearExitError={area.clearExitError}
            onRequestDeath={death.openDeathForm}
            setServerTerneros={area.setTerneros}
            feedingDelays={feeding}
            immunity={immunity}
          />
        ) : null}

        {section === "alertas-peones" ? (
          <div className="mx-auto max-w-5xl">
            <div role="status" aria-live="polite" className={alertMessage ? "mb-4" : undefined}>
              {alertMessage ? (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  {alertMessage}
                </p>
              ) : null}
            </div>
            <AlertInbox
              alerts={peonAlerts.alerts}
              loading={peonAlerts.loading}
              loaded={peonAlerts.loaded}
              error={peonAlerts.error}
              onRetry={peonAlerts.refresh}
              performedBy={currentUser.email}
              onChanged={async (text) => {
                await peonAlerts.refresh();
                setAlertMessage(text);
              }}
              // Guachera's animals list has no external selection: open its section.
              onGoToAnimal={(alert) => {
                setFocusCalfId(alert.calfId);
                setSection("historial-clinico");
              }}
            />
          </div>
        ) : null}

        {section === "farmacia" ? (
          <VetPharmacyOrders
            defaultArea="GUACHERA"
            stockPageSize={5}
            user={{ email: currentUser.email, nombre: currentUser.nombre, rol: "VETERINARIO", areas: currentUser.areas }}
          />
        ) : null}

        {section === "tablero" ? (
          <GuacheraDashboard immunity={immunity} onBack={() => setSection("guachera")} />
        ) : null}

        {section === "guachera" ? (
          <>
            {/* Feature 027: the whole state of the guachera. */}
            <button
              type="button"
              onClick={() => setSection("tablero")}
              className="mb-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left hover:bg-muted/50"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f5d42]/10 text-[#1f5d42]">
                  <BarChart3 size={18} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-foreground">Tablero de la guachera</span>
                  <span className="block text-xs text-muted-foreground">
                    Inmunidad, muertes, desleches, causas y enfermedades
                  </span>
                </span>
              </span>
              <ChevronRight size={18} className="text-muted-foreground" aria-hidden="true" />
            </button>
            <TodayTreatmentsCard
              area="GUACHERA"
              performedBy={currentUser.email}
              onSeeAll={() => setSection("clinica")}
            />
          <GuacheraOverview
            ingresados={ingresados}
            jaulasOcupadas={area.jaulasOcupadas}
            jaulasCapacidad={area.jaulasCapacidad}
            corralesOcupados={area.corralesOcupados}
            corralesCapacidad={area.corralesCapacidad}
            corralesTernerosPorGrupo={area.corralesTernerosPorGrupo}
            milkOrder={milkOrder}
            guacheraOverviewView={overviewView}
            setGuacheraOverviewView={setOverviewView}
            setGuacheraView={setView}
            transferQueue={area.transferQueue}
            pens={area.pens.pens}
            onOpenZone={(id) => {
              setZone(id);
              setSection("zona");
            }}
            currentUser={currentUser}
            onRefresh={refresh}
          />
            {/* Milk goes last, after the distribution (feature 026 S3). */}
            <MilkOrderCards order={milkOrder} />
            <MilkTemperatureCard performedBy={currentUser.email} />
          </>
        ) : null}

        {section === "zona" ? (
          <GuacheraZoneTreatments
            zone={zone}
            calves={ingresados}
            pens={area.pens.pens}
            performedBy={currentUser.email}
            onBack={() => setSection("guachera")}
          />
        ) : null}

        {section === "corrales" ? (
          <GuacheraPens
            pens={area.pens.pens}
            groupEvents={area.pens.groupEvents}
            returns={area.pens.returns}
            loading={area.pens.loading}
            error={area.pens.error}
            calves={ingresados}
            performedBy={currentUser.email}
            feedingDelays={feeding}
            onChanged={async () => {
              // A group exit changes the calf list too.
              await Promise.all([area.pens.refresh(), refresh()]);
            }}
            onRetry={() => void area.pens.refresh()}
          />
        ) : null}

        {section === "clinica" ? (
          // Today's doses live in Clínica, next to the protocols (feature 026 S7).
          <div className="space-y-8">
            <TodayTreatmentsView area="GUACHERA" performedBy={currentUser.email} />
            <ClinicaView />
          </div>
        ) : null}

        {section === "exportar" ? (
          <GuacheraReportes
            ingresados={ingresados}
            setGuacheraView={setView}
            exportSexFilter={area.exportSexFilter}
            setExportSexFilter={area.setExportSexFilter}
            exportSeleccion={area.exportSeleccion}
            setExportSeleccion={area.setExportSeleccion}
            exportarDeslechado={area.exportarDeslechado}
            exportarSeleccionados={area.exportarSeleccionados}
            handleImport={area.handleImport}
            importedData={area.importedData}
            setImportedData={area.setImportedData}
            importError={area.importError}
            setImportError={area.setImportError}
          />
        ) : null}

        {section === "reportes" ? (
          <ComingSoon
            icon={FileText}
            title="Reportes"
            description="Reportes de ingresos, egresos, tratamientos y métricas de desempeño del módulo de guachera. Exportación a PDF y Excel."
          />
        ) : null}
      </VetLayout>
      {death.deathTarget ? (
        <DeathFormModal
          ternero={death.deathTarget}
          saving={death.savingDeath}
          error={death.deathError}
          onConfirm={death.confirmDeath}
          onCancel={death.cancelDeath}
        />
      ) : null}
    </>
  );
}
