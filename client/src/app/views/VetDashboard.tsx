import HistorialClinico from "../../modules/guachera/components/HistorialClinico";
import { ClinicaView } from "../../modules/clinica";
import {
  Clock,
  AlertTriangle,
  Home,
  Heart,
  FileText,
  ShieldCheck,
  Cross,
  Milk,
  Download,
  MoreHorizontal,
  Pill,
  X,
} from "lucide-react";

import type { Ternero, Rol, RegistroLeche } from "../../types";
import DashboardLayout from "../components/DashboardLayout";
import { usePrePartoState } from "../../modules/preparto/hooks/usePrePartoState";

// Guachera module
import {
  GuacheraOverview,
  GuacheraEtapas,
  GuacheraLitros,
  GuacheraReportes,
} from "../../modules/guachera";
import type {
  UseTransferQueueReturn,
  ExitReadiness,
} from "../../modules/guachera";
import { useState } from "react";

import { TratamientosHoyView } from "../../modules/guachera/components/TratamientosHoyView";
import { VetPharmacyOrders } from "../../modules/farmacia";

interface VetDashboardProps {
  currentUser: { email: string; nombre: string } | null;
  onSwitchRole: (rol: Rol) => void;

  // Navigation
  vetArea:
    | "guachera"
    | "historial-clinico"
    | "clinica"
    | "litros"
    | "exportar"
    | "alertas"
    | "reportes"
    | "farmacia";
  setVetArea: (
    v:
      | "guachera"
      | "historial-clinico"
      | "clinica"
      | "litros"
      | "exportar"
      | "alertas"
      | "reportes"
      | "farmacia",
  ) => void;
  guacheraView:
    "litros" | "exportar" | "panel" | "tratamientos-hoy" | "gestion-etapas";
  setGuacheraView: (
    v: "litros" | "exportar" | "panel" | "tratamientos-hoy" | "gestion-etapas",
  ) => void;
  guacheraOverviewView: "etapa" | "semana";
  setGuacheraOverviewView: (v: "etapa" | "semana") => void;
  onRequestDeath: (t: Ternero) => void;

  // Pre-parto derived data
  preParto: ReturnType<typeof usePrePartoState>;
  transferQueue: UseTransferQueueReturn;
  serverTernerosCount: number;
  vetAction: (
    id: string,
    action: "LISTO" | "NO_LISTO" | "INGRESADO",
    pesoIngreso?: number,
  ) => void;

  // Guachera state
  ingresados: Ternero[];
  confirmChange: {
    ternero: Ternero;
    desde: string | null | undefined;
    hasta: string;
  } | null;
  setConfirmChange: (
    v: {
      ternero: Ternero;
      desde: string | null | undefined;
      hasta: string;
    } | null,
  ) => void;
  currentUserGuachera: { email: string; nombre: string } | null;
  setServerTerneros: React.Dispatch<React.SetStateAction<Ternero[]>>;
  setSelected: (t: Ternero | null) => void;
  jaulasOcupadas: number;
  jaulasCapacidad: number;
  setJaulasCapacidad: (v: number) => void;
  corralesOcupados: number;
  corralesCapacidad: number;
  corralesTernerosPorGrupo: number;
  atrasados: Record<string, number>;
  setAtrasados: (v: Record<string, number>) => void;
  registrosLeche: RegistroLeche[];
  setRegistrosLeche: (v: RegistroLeche[]) => void;
  litrosMananaTemp: string;
  setLitrosMananaTemp: (v: string) => void;
  litrosMananaHora: string;
  setLitrosMananaHora: (v: string) => void;
  litrosMananaBrix: string;
  setLitrosMananaBrix: (v: string) => void;
  litrosTardeTemp: string;
  setLitrosTardeTemp: (v: string) => void;
  litrosTardeHora: string;
  setLitrosTardeHora: (v: string) => void;
  litrosTardeBrix: string;
  setLitrosTardeBrix: (v: string) => void;
  exportSexFilter: "todos" | "M" | "H";
  setExportSexFilter: (v: "todos" | "M" | "H") => void;
  exportSeleccion: Set<string>;
  setExportSeleccion: (v: Set<string>) => void;
  exportarDeslechado: (t: Ternero) => void;
  exportarSeleccionados: () => void;
  handleImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  importedData: Ternero[] | null;
  setImportedData: (v: Ternero[] | null) => void;
  importError: string | null;
  setImportError: (v: string | null) => void;

  // Egreso de Guachera (feature 005)
  exitReadiness: Record<string, ExitReadiness>;
  exitReadinessLoading: boolean;
  exitReadinessError: string | null;
  exitingId: string | null;
  exitError: string | null;
  onExit: (id: string) => Promise<boolean>;
  clearExitError: () => void;
  guacheraHistorico: Ternero[];
}

export default function VetDashboard({
  currentUser,
  onSwitchRole,
  vetArea,
  setVetArea,
  guacheraView,
  setGuacheraView,
  guacheraOverviewView,
  setGuacheraOverviewView,
  onRequestDeath,
  preParto,
  transferQueue,
  ingresados,
  confirmChange,
  setConfirmChange,
  currentUserGuachera,
  setServerTerneros,
  setSelected,
  jaulasOcupadas,
  jaulasCapacidad,
  setJaulasCapacidad,
  corralesOcupados,
  corralesCapacidad,
  corralesTernerosPorGrupo,
  atrasados,
  setAtrasados,
  registrosLeche,
  setRegistrosLeche,
  litrosMananaTemp,
  setLitrosMananaTemp,
  litrosMananaHora,
  setLitrosMananaHora,
  litrosMananaBrix,
  setLitrosMananaBrix,
  litrosTardeTemp,
  setLitrosTardeTemp,
  litrosTardeHora,
  setLitrosTardeHora,
  litrosTardeBrix,
  setLitrosTardeBrix,
  exportSexFilter,
  setExportSexFilter,
  exportSeleccion,
  setExportSeleccion,
  exportarDeslechado,
  exportarSeleccionados,
  handleImport,
  importedData,
  setImportedData,
  importError,
  setImportError,
  exitReadiness,
  exitReadinessLoading,
  exitReadinessError,
  exitingId,
  exitError,
  onExit,
  clearExitError,
  guacheraHistorico,
}: VetDashboardProps) {
  const vetAreas = [
    {
      id: "guachera" as const,
      label: "Guachera",
      icon: Home,
      count: ingresados.length,
    },
    {
      id: "historial-clinico" as const,
      label: "Animales",
      icon: Heart,
      count: null,
    },
    { id: "clinica" as const, label: "Clínica", icon: Cross, count: null },
    { id: "litros" as const, label: "Leche", icon: Milk, count: null },
    { id: "farmacia" as const, label: "Pedidos a farmacia", icon: Pill, count: null },
    {
      id: "exportar" as const,
      label: "Exportar datos",
      icon: Download,
      count: null,
    },
    {
      id: "alertas" as const,
      label: "Alertas Clínicas",
      icon: AlertTriangle,
      count: 0,
      coming: true,
    },
    {
      id: "reportes" as const,
      label: "Reportes",
      icon: FileText,
      count: null,
      coming: true,
    },
  ];
  const [moreOpen, setMoreOpen] = useState(false);
  const bottomTabs = [
    { id: "guachera" as const, label: "Guachera", icon: Home },
    { id: "historial-clinico" as const, label: "Animales", icon: Heart },
    { id: "clinica" as const, label: "Clinica", icon: Cross },
    { id: "litros" as const, label: "Leche", icon: Milk },
  ] as const;
  const isMoreActive =
    vetArea === "exportar" ||
    vetArea === "alertas" ||
    vetArea === "reportes" ||
    vetArea === "farmacia";
  const renderNavigation = (closeMenu: () => void) => (
    <>
      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto min-h-0 p-3 space-y-0.5">
        <p className="font-mono text-[11px] tracking-widest text-white/30 uppercase mb-1.5 px-3">
          Panel Veterinario
        </p>
        {vetAreas.map(({ id, label, icon: Icon, count, coming }) => (
          <button
            key={id}
            aria-current={vetArea === id ? "page" : undefined}
            onClick={() => {
              closeMenu();
              setVetArea(id);
            }}
            disabled={coming}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              coming
                ? "text-white/30 cursor-not-allowed"
                : vetArea === id
                  ? "bg-accent/20 text-accent-foreground shadow-sm"
                  : "text-white/60 hover:text-white/90 hover:bg-white/5"
            }`}
          >
            <Icon size={16} />
            <span className="flex-1 text-left">{label}</span>
            {count !== null && (
              <span
                className={`text-xs font-mono font-bold ${coming ? "text-white/20" : "text-white/50"}`}
              >
                {count}
              </span>
            )}
            {coming && (
              <span className="text-[10px] font-mono tracking-widest text-amber-600/60 uppercase">
                Pronto
              </span>
            )}
          </button>
        ))}
      </nav>
      {/* Quick info — fixed */}
      <div className="px-4 py-3 border-t border-white/10 flex-shrink-0">
        <p className="font-mono text-[11px] tracking-widest text-white/30 uppercase mb-2 px-1">
          Próximos Ingresos
        </p>
        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/50">Ya en guachera</span>
            <span className="text-sm font-bold text-blue-400 font-mono">
              {ingresados.length}
            </span>
          </div>
        </div>
      </div>
      {/* Logout — fixed at very bottom */}
      <div className="px-4 py-3.5 border-t border-white/10 flex-shrink-0">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5">
          <ShieldCheck size={13} className="text-white/50" />
          <span className="text-xs text-white/70">{currentUser?.nombre}</span>
        </div>
      </div>
    </>
  );

  return (
    <DashboardLayout
      role="VETERINARIO"
      menuLabel="veterinaria"
      onSwitchRole={onSwitchRole}
      renderNavigation={renderNavigation}
    >

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {/* ── Full-height Animales view ── */}
        {vetArea === "historial-clinico" ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden pb-[calc(var(--vet-bottom-nav-height,60px)+env(safe-area-inset-bottom,0px))] lg:pb-0">            <HistorialClinico
              userNombre={currentUser?.nombre ?? ""}
              ingresadosTerneros={guacheraHistorico}
              exitReadiness={exitReadiness}
              exitReadinessLoading={exitReadinessLoading}
              exitReadinessError={exitReadinessError}
              exitingId={exitingId}
              exitError={exitError}
              onExit={onExit}
              clearExitError={clearExitError}
              onRequestDeath={onRequestDeath}
              setServerTerneros={setServerTerneros}
            />
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6 vet-bottom-nav-offset scroll-pb-24">
            {vetArea === "farmacia" && (
              <VetPharmacyOrders
                user={{
                  email: currentUser?.email ?? "",
                  nombre: currentUser?.nombre ?? "",
                  rol: "VETERINARIO",
                }}
              />
            )}

            {/* ═══ GUACHERA PANEL ═══ */}
            {vetArea === "guachera" && (
              <>
                {guacheraView === "panel" && (
                  <GuacheraOverview
                    ingresados={ingresados}
                    jaulasOcupadas={jaulasOcupadas}
                    jaulasCapacidad={jaulasCapacidad}
                    corralesOcupados={corralesOcupados}
                    corralesCapacidad={corralesCapacidad}
                    corralesTernerosPorGrupo={corralesTernerosPorGrupo}
                    guacheraOverviewView={guacheraOverviewView}
                    setGuacheraOverviewView={setGuacheraOverviewView}
                    setGuacheraView={setGuacheraView}
                    transferQueue={transferQueue}
                    currentUser={currentUser}
                    onOpenClinica={() => setGuacheraView("tratamientos-hoy")}
                  />
                )}
                {guacheraView === "tratamientos-hoy" && (
                  <TratamientosHoyView
                    onBack={() => setGuacheraView("panel")}
                  />
                )}
              </>
            )}

            {/* ═══ CLÍNICA ═══ */}
            {vetArea === "clinica" && <ClinicaView />}

            {/* ==== Litros ==== */}
            {vetArea === "litros" && (
              <GuacheraLitros
                ingresados={ingresados}
                corralesTernerosPorGrupo={corralesTernerosPorGrupo}
                setGuacheraView={setGuacheraView}
                atrasados={atrasados}
                setAtrasados={setAtrasados}
                registrosLeche={registrosLeche}
                setRegistrosLeche={setRegistrosLeche}
                litrosMananaTemp={litrosMananaTemp}
                setLitrosMananaTemp={setLitrosMananaTemp}
                litrosMananaHora={litrosMananaHora}
                setLitrosMananaHora={setLitrosMananaHora}
                litrosMananaBrix={litrosMananaBrix}
                setLitrosMananaBrix={setLitrosMananaBrix}
                litrosTardeTemp={litrosTardeTemp}
                setLitrosTardeTemp={setLitrosTardeTemp}
                litrosTardeHora={litrosTardeHora}
                setLitrosTardeHora={setLitrosTardeHora}
                litrosTardeBrix={litrosTardeBrix}
                setLitrosTardeBrix={setLitrosTardeBrix}
              />
            )}

            {/* ==== Exportar data ==== */}
            {vetArea === "exportar" && (
              <GuacheraReportes
                ingresados={ingresados}
                setGuacheraView={setGuacheraView}
                exportSexFilter={exportSexFilter}
                setExportSexFilter={setExportSexFilter}
                exportSeleccion={exportSeleccion}
                setExportSeleccion={setExportSeleccion}
                exportarDeslechado={exportarDeslechado}
                exportarSeleccionados={exportarSeleccionados}
                handleImport={handleImport}
                importedData={importedData}
                setImportedData={setImportedData}
                importError={importError}
                setImportError={setImportError}
              />
            )}

            {/* ═══ ALERTAS (placeholder) ═══ */}
            {vetArea === "alertas" && (
              <div className="max-w-2xl mx-auto text-center py-16">
                <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <AlertTriangle size={28} className="text-muted-foreground" />
                </div>
                <h2 className="font-serif text-2xl text-foreground mb-2">
                  Alertas Clínicas
                </h2>
                <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                  Central de alertas clínicas. Recibirá notificaciones
                  automáticas sobre terneros con signos de enfermedad, calostro
                  negativo o tiempos de pre-parto excedidos.
                </p>
                <div className="mt-6 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-700">
                  <Clock size={12} /> Próximamente
                </div>
              </div>
            )}

            {/* ═══ REPORTES (placeholder) ═══ */}
            {vetArea === "reportes" && (
              <div className="max-w-2xl mx-auto text-center py-16">
                <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <FileText size={28} className="text-muted-foreground" />
                </div>
                <h2 className="font-serif text-2xl text-foreground mb-2">
                  Reportes
                </h2>
                <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                  Reportes de ingresos, egresos, tratamientos y métricas de
                  desempeño del módulo de guachera. Exportación a PDF y Excel.
                </p>
                <div className="mt-6 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-700">
                  <Clock size={12} /> Próximamente
                </div>
              </div>
            )}
          </main>
        )}
      </div>
      {/* Sheet "Más" en mobile */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <div
            className="absolute inset-x-0 rounded-t-2xl border-t border-[#dfd8c7] bg-[#fbf8f1] p-4 shadow-lg"
            style={{
              bottom:
                "calc(var(--vet-bottom-nav-height) + env(safe-area-inset-bottom, 0px))",
            }}
          >
            {" "}
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-[#6f695b]">
                Más opciones
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-1 text-[#5e584a] hover:bg-[#ece6d5]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setVetArea("farmacia");
                  setMoreOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1e1b15] hover:bg-[#efe9d8]"
              >
                <Pill size={16} />
                Pedidos a farmacia
              </button>
              <button
                type="button"
                onClick={() => {
                  setVetArea("exportar");
                  setMoreOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1e1b15] hover:bg-[#efe9d8]"
              >
                <Download size={16} />
                Exportar datos
              </button>
              <button
                type="button"
                disabled
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-[#6f695b]/60"
              >
                <span className="flex items-center gap-3">
                  <AlertTriangle size={16} />
                  Alertas Clínicas
                </span>
                <span className="font-mono text-[10px] uppercase">Pronto</span>
              </button>
              <button
                type="button"
                disabled
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-[#6f695b]/60"
              >
                <span className="flex items-center gap-3">
                  <FileText size={16} />
                  Reportes
                </span>
                <span className="font-mono text-[10px] uppercase">Pronto</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom bar mobile — Veterinario */}
      <nav
        aria-label="Navegación veterinario"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#18240e] bg-[#223314] text-[#f3efe4] lg:hidden"
        style={{
          height:
            "calc(var(--vet-bottom-nav-height) + env(safe-area-inset-bottom, 0px))",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        <ul className="grid h-full grid-cols-5">
          {bottomTabs.map(({ id, label, icon: Icon }) => {
            const active = vetArea === id;
            return (
              <li key={id} className="relative flex">
                {active && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#d8d1b8]"
                  />
                )}
                <button
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    setMoreOpen(false);
                    setVetArea(id);
                  }}
                  className={`flex min-h-[60px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-[#2b3f19] text-[#fbf8f1]"
                      : "text-[#d5d0c0]/80 hover:text-[#fbf8f1]"
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.25 : 1.8} />
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}

          <li className="relative flex">
            {(isMoreActive || moreOpen) && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#d8d1b8]"
              />
            )}
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`flex min-h-[60px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors ${
                isMoreActive || moreOpen
                  ? "bg-[#2b3f19] text-[#fbf8f1]"
                  : "text-[#d5d0c0]/80 hover:text-[#fbf8f1]"
              }`}
            >
              <MoreHorizontal size={18} />
              <span className="truncate">Más</span>
            </button>
          </li>
        </ul>
      </nav>
    </DashboardLayout>
  );
}
