import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Clock,
  Cross,
  Download,
  FileText,
  Heart,
  Home,
  Milk,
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
import { useGuacheraArea } from "../hooks/useGuacheraArea";
import HistorialClinico from "../components/HistorialClinico";
import { TratamientosHoyView } from "../components/TratamientosHoyView";
import GuacheraOverview from "./GuacheraOverview";
import GuacheraLitros from "./GuacheraLitros";
import GuacheraReportes from "./GuacheraReportes";

type GuacheraSection =
  | "guachera"
  | "historial-clinico"
  | "clinica"
  | "litros"
  | "exportar"
  | "alertas"
  | "alertas-peones"
  | "reportes"
  | "farmacia";
type GuacheraView = "litros" | "exportar" | "panel" | "tratamientos-hoy" | "gestion-etapas";

const BOTTOM_ITEMS: string[] = ["alertas-peones", "guachera", "historial-clinico", "clinica", "litros"];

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

/** Vet panel of the Guachera area: overview, transfer queue, clinic, milk, exports and pharmacy. */
export default function GuacheraVetPanel({
  currentUser,
  onSwitchUser,
  areaSelector,
}: GuacheraVetPanelProps) {
  const [section, setSection] = useState<GuacheraSection>("guachera");
  // Calf opened from an alert's "Ir al animal"; plain navigation clears it.
  const [focusCalfId, setFocusCalfId] = useState<string | null>(null);
  const [view, setView] = useState<GuacheraView>("panel");
  const [overviewView, setOverviewView] = useState<"etapa" | "semana">("etapa");

  const area = useGuacheraArea(currentUser);
  const { ingresados, refresh } = area;
  const peonAlerts = useOpenAlerts("GUACHERA");
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const death = useDeathRegistration({
    performedBy: currentUser.email,
    onRegistered: refresh,
  });

  const navItems: VetNavItem[] = [
    { id: "alertas-peones", label: "Alertas", icon: Siren, count: peonAlerts.alerts.length },
    { id: "guachera", label: "Guachera", icon: Home, count: ingresados.length },
    { id: "historial-clinico", label: "Animales", icon: Heart },
    { id: "clinica", label: "Clínica", icon: Cross },
    { id: "litros", label: "Leche", icon: Milk },
    { id: "farmacia", label: "Farmacia", icon: Pill },
    { id: "exportar", label: "Exportar datos", icon: Download },
    { id: "alertas", label: "Alertas Clínicas", icon: AlertTriangle, count: 0, coming: true },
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
        activeId={section}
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
              error={peonAlerts.error}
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
            user={{ email: currentUser.email, nombre: currentUser.nombre, rol: "VETERINARIO", areas: currentUser.areas }}
          />
        ) : null}

        {section === "guachera" && view === "tratamientos-hoy" ? (
          <TratamientosHoyView onBack={() => setView("panel")} />
        ) : null}
        {section === "guachera" && view !== "tratamientos-hoy" ? (
          <GuacheraOverview
            ingresados={ingresados}
            jaulasOcupadas={area.jaulasOcupadas}
            jaulasCapacidad={area.jaulasCapacidad}
            corralesOcupados={area.corralesOcupados}
            corralesCapacidad={area.corralesCapacidad}
            corralesTernerosPorGrupo={area.corralesTernerosPorGrupo}
            guacheraOverviewView={overviewView}
            setGuacheraOverviewView={setOverviewView}
            setGuacheraView={setView}
            transferQueue={area.transferQueue}
            currentUser={currentUser}
            onOpenClinica={() => setView("tratamientos-hoy")}
          />
        ) : null}

        {section === "clinica" ? <ClinicaView /> : null}

        {section === "litros" ? (
          <GuacheraLitros
            ingresados={ingresados}
            corralesTernerosPorGrupo={area.corralesTernerosPorGrupo}
            setGuacheraView={setView}
            atrasados={area.atrasados}
            setAtrasados={area.setAtrasados}
            registrosLeche={area.registrosLeche}
            setRegistrosLeche={area.setRegistrosLeche}
            litrosMananaTemp={area.litrosMananaTemp}
            setLitrosMananaTemp={area.setLitrosMananaTemp}
            litrosMananaHora={area.litrosMananaHora}
            setLitrosMananaHora={area.setLitrosMananaHora}
            litrosMananaBrix={area.litrosMananaBrix}
            setLitrosMananaBrix={area.setLitrosMananaBrix}
            litrosTardeTemp={area.litrosTardeTemp}
            setLitrosTardeTemp={area.setLitrosTardeTemp}
            litrosTardeHora={area.litrosTardeHora}
            setLitrosTardeHora={area.setLitrosTardeHora}
            litrosTardeBrix={area.litrosTardeBrix}
            setLitrosTardeBrix={area.setLitrosTardeBrix}
          />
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

        {section === "alertas" ? (
          <ComingSoon
            icon={AlertTriangle}
            title="Alertas Clínicas"
            description="Central de alertas clínicas. Recibirá notificaciones automáticas sobre terneros con signos de enfermedad, calostro negativo o tiempos de pre-parto excedidos."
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
