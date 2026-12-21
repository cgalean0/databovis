import { animalNumber, formatAnimalId } from "../../../utils/ids";
import {
  CheckCircle, Clock, AlertTriangle, Home, Heart,
  FileText, Download, ShieldCheck, Settings,
  TrendingUp, TrendingDown, Droplets, BarChart2, ArrowLeft,
  Calendar,
} from "lucide-react";

import type { Ternero, Usuario, View } from "../../../types";
import DashboardLayout from "../../../app/components/DashboardLayout";
import { fmtShort, diasEnGuachera } from "../../../utils/dates";
import { isDeslechado } from "../../../utils/stages";
import { StatusPill, EstadoText, StageBadge } from "../../../components/ui/display";
import { downloadImportTxt } from "../../../utils/export";
import AdminHealthPanel from "../components/AdminHealthPanel";
import { transferReport } from "../data/transferReport.ts";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import CostSettingsView from "../costos/views/CostSettingsView";

interface AdminDashboardProps {
  currentUser: Pick<Usuario, "email" | "nombre" | "rol"> | null;
  onSwitchUser: (email: string) => void;
  setView: (v: View) => void;

  // Navigation
  adminArea: "dashboard" | "preparto" | "guachera" | "feedlot" | "tambo" | "costos";
  setAdminArea: (v: "dashboard" | "preparto" | "guachera" | "feedlot" | "tambo" | "costos") => void;
  adminChartPeriod: "mensual" | "6-meses" | "anual";
  setAdminChartPeriod: (v: "mensual" | "6-meses" | "anual") => void;
  adminGuacheraExport: boolean;
  setAdminGuacheraExport: (v: boolean) => void;

  // Data
  serverTerneros: Ternero[];
  ingresados: Ternero[];
  /** Calves that already left guachera, for the month figures (spec 023 S1). */
  egresados: Ternero[];
  jaulasOcupadas: number;
  jaulasCapacidad: number;
  setJaulasCapacidad: (v: number) => void;
  corralesOcupados: number;
  corralesCapacidad: number;
  setCorralesCapacidad: (v: number) => void;
  corralesTernerosPorGrupo: number;
  setCorralesTernerosPorGrupo: (v: number) => void;

  // Export/Import
  exportarDeslechado: (t: Ternero) => void;
  exportarTodosDeslechados: () => void;
  handleImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  importedData: any;
  setImportedData: (v: any) => void;
  importError: string | null;
  setImportError: (v: string | null) => void;
}

export default function AdminDashboard({
  currentUser,
  onSwitchUser,
  setView,
  adminArea,
  setAdminArea,
  adminChartPeriod,
  setAdminChartPeriod,
  adminGuacheraExport,
  setAdminGuacheraExport,
  serverTerneros,
  ingresados,
  jaulasOcupadas,
  jaulasCapacidad,
  setJaulasCapacidad,
  corralesOcupados,
  corralesCapacidad,
  setCorralesCapacidad,
  corralesTernerosPorGrupo,
  setCorralesTernerosPorGrupo,
  exportarDeslechado,
  exportarTodosDeslechados,
  handleImport,
  importedData,
  setImportedData,
  importError,
  setImportError,
  egresados,
}: AdminDashboardProps) {
  // Real figures only: month admissions/exits, average stay and colostrum (spec 023 S1).
  const guacheraReport = transferReport(ingresados, egresados);
  const colostrumTotal = guacheraReport.colostrum.given + guacheraReport.colostrum.notGiven;
  const colostrumPct = (part: number) => (colostrumTotal === 0 ? 0 : Math.round((part / colostrumTotal) * 100));
  // Animal tables show one page at a time (spec 023 S6); counts keep using the full lists.
  const prepartoRows = serverTerneros.filter((t) => t.estadoPreparto !== "INGRESADO");
  const prepartoPage = usePagination(prepartoRows);
  const deslechadosRows = serverTerneros.filter(
    (t) => t.estadoPreparto === "INGRESADO" && t.etapaActual && isDeslechado(t.etapaActual),
  );
  const deslechadosPage = usePagination(deslechadosRows);
  const importedRows: any[] = importedData?.animales ?? [];
  const importedPage = usePagination(importedRows);
  const areas = [
    { id: "dashboard" as const, label: "Dashboard General", icon: BarChart2 },
    { id: "preparto" as const, label: "Pre-Parto", icon: Heart },
    { id: "guachera" as const, label: "Guachera", icon: Home },
    { id: "feedlot" as const, label: "Feedlot / Carne", icon: TrendingUp },
    { id: "tambo" as const, label: "Tambo / Leche", icon: Droplets },
    { id: "costos" as const, label: "Configuración de costos", icon: Settings },
  ];

  const renderNavigation = (closeMenu: () => void) => (
    <>
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {areas.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-current={adminArea === id ? "page" : undefined}
            onClick={() => {
              closeMenu();
              setAdminArea(id);
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm font-medium transition-all ${
              adminArea === id
                ? "bg-accent/20 text-accent-foreground shadow-sm"
                : "text-white/60 hover:text-white/90 hover:bg-white/5"
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
      <div className="px-4 py-3.5 border-t border-white/10 space-y-1">
        <button
          onClick={() => {
            closeMenu();
            setView("admin-report");
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/50 hover:text-white/80 hover:bg-white/5 transition-all"
        >
          <FileText size={14} /> Reporte de Traspaso
        </button>
      </div>
    </>
  );

  return (
    <DashboardLayout
      menuLabel="administración"
      onSwitchUser={onSwitchUser}
      renderNavigation={renderNavigation}
    >
      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-4 md:px-6 py-3 hidden md:flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{adminArea === "dashboard" ? "Panel de control" : areas.find(a => a.id === adminArea)?.label}</p>
            <h1 className="font-serif text-xl text-foreground leading-tight">
              {adminArea === "dashboard" && "Resumen del Campo"}
              {adminArea === "preparto" && "Módulo Pre-Parto"}
              {adminArea === "guachera" && "Módulo Guachera"}
              {adminArea === "feedlot" && "Feedlot / Engorde"}
              {adminArea === "tambo" && "Tambo / Producción Lechera"}
              {adminArea === "costos" && "Configuración de costos"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
              <ShieldCheck size={13} />
              {currentUser?.nombre}
              <span className="ml-1 px-1.5 py-0.5 bg-accent/10 text-accent border border-accent/20 rounded text-[11px] font-bold uppercase tracking-widest">Admin</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 md:px-6 py-6">

          {adminArea === "costos" && currentUser && <CostSettingsView currentUser={currentUser} />}

          {/* ═══ DASHBOARD GENERAL ═══ */}
          {adminArea === "dashboard" && (
            <div className="max-w-5xl mx-auto space-y-6">
              <AdminHealthPanel
                periodo={adminChartPeriod}
                setPeriodo={setAdminChartPeriod}
              />

              {/* Alertas de Capacidad */}
              {(() => {
                const jaulaPct = jaulasCapacidad > 0 ? jaulasOcupadas / jaulasCapacidad : 0;
                const corralPct = corralesCapacidad > 0 ? corralesOcupados / corralesCapacidad : 0;
                const jaulaLibres = jaulasCapacidad - jaulasOcupadas;
                const corralLibres = corralesCapacidad - corralesOcupados;
                const alerts: { type: string; msg: string }[] = [];
                if (jaulaPct >= 1) alerts.push({ type: "red", msg: "Sin jaulas disponibles. No se pueden ingresar más hembras." });
                else if (jaulaPct >= 0.8) alerts.push({ type: "amber", msg: `Jaulas casi llenas. Quedan ${jaulaLibres} disponible${jaulaLibres !== 1 ? "s" : ""}.` });
                if (corralPct >= 1) alerts.push({ type: "red", msg: "Sin corrales disponibles." });
                else if (corralPct >= 0.8) alerts.push({ type: "amber", msg: `Corrales casi llenos. Quedan ${corralLibres} disponible${corralLibres !== 1 ? "s" : ""}.` });
                return (
                  <div className="space-y-2">
                    {alerts.length === 0 ? (
                      <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
                        <CheckCircle size={16} className="text-emerald-500" />
                        <p className="text-sm text-muted-foreground">Ninguna alerta de capacidad activa</p>
                      </div>
                    ) : alerts.map((a, i) => (
                      <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border ${a.type === "red" ? "bg-red-50 border-red-200 text-red-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
                        <span className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${a.type === "red" ? "bg-red-500" : "bg-amber-500"}`} />
                        <p className="text-sm font-medium">{a.msg}</p>
                      </div>
                    ))}
                  </div>
                );
              })()}

            </div>
          )}

          {/* ═══ PRE-PARTO ═══ */}
          {adminArea === "preparto" && (
            <div className="max-w-5xl mx-auto space-y-6">
              {(() => {
                const total = serverTerneros.length;
                const ingresadosCalc = serverTerneros.filter(t => t.estadoPreparto === "INGRESADO" && t.fechaIngresoGuachera);
                const con24h = ingresadosCalc.filter(t => {
                  if (!t.fechaIngresoGuachera) return false;
                  const diffH = (Date.now() - new Date(t.fechaIngresoGuachera).getTime()) / 36e5;
                  return diffH >= 24;
                });
                const exitoPct = total > 0 ? Math.round((con24h.length / total) * 100) : 0;

                // Mortandad estimada: NO_LISTO con indicadores críticos al nacer
                const mortandad = serverTerneros.filter(t =>
                  t.estadoPreparto === "NO_LISTO"
                  && (t.estadoGeneral === "Crítico" || (t.malformaciones && t.dificultadRespiratoria))
                );
                const mortPct = total > 0 ? Math.round((mortandad.length / total) * 100) : 0;

                return (
                  <div className="grid grid-cols-3 gap-5">
                    {/* Exito */}
                    <div className="bg-card border-2 border-emerald-300 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-medium text-muted-foreground leading-snug">Partos Exitosos</p>
                        <CheckCircle size={18} className="text-emerald-600" />
                      </div>
                      <p className="font-serif text-5xl text-foreground leading-none">{exitoPct}%</p>
                      <p className="text-xs font-medium text-muted-foreground mt-3">
                        {con24h.length} de {total} pasaron a guachera (+24h)
                      </p>
                    </div>

                    {/* Mortandad */}
                    <div className="bg-card border-2 border-red-300 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-medium text-muted-foreground leading-snug">Mortandad al Nacimiento</p>
                        <AlertTriangle size={18} className="text-red-600" />
                      </div>
                      <p className="font-serif text-5xl text-foreground leading-none">{mortPct}%</p>
                      <p className="text-xs font-medium text-muted-foreground mt-3">
                        {mortandad.length} {mortandad.length === 1 ? "ternero con condiciones críticas" : "terneros con condiciones críticas"}
                      </p>
                    </div>

                    {/* Natalidad */}
                    <div className="bg-card border-2 border-sky-300 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-medium text-muted-foreground leading-snug">Nacidos Vivos</p>
                        <Heart size={18} className="text-sky-600" />
                      </div>
                      <p className="font-serif text-5xl text-foreground leading-none">{total}</p>
                      <p className="text-xs font-medium text-muted-foreground mt-3">
                        {serverTerneros.filter(t => {
                          const m = new Date(t.fechaNacimiento).getMonth();
                          const y = new Date(t.fechaNacimiento).getFullYear();
                          const now = new Date();
                          return m === now.getMonth() && y === now.getFullYear();
                        }).length} registrados este mes
                      </p>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <p className="font-serif text-base text-foreground">Terneros en Pre-Parto</p>
                  <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                    {prepartoRows.length} terneros sin ingresar a guachera
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted border-b border-border">
                        {["Identificación", "Nacimiento", "Vaca Madre", "Sexo", "Peso", "Est. General", "Estado"].map(h => (
                          <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {prepartoPage.items.map(t => (
                        <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(t)}</p>
                            {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">Btn {formatAnimalId(t.botonIdentificatorio)}</p>}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">{fmtShort(t.fechaNacimiento)}</td>
                          <td className="px-4 py-3 font-mono text-xs">{formatAnimalId(t.vacaMadre)}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                          <td className="px-4 py-3 font-mono text-xs">{t.peso} kg</td>
                          <td className="px-4 py-3"><EstadoText estado={t.estadoGeneral} /></td>
                          <td className="px-4 py-3"><StatusPill estado={t.estadoPreparto} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-5 pb-4">
                  <Pagination page={prepartoPage} onPageChange={prepartoPage.setPage} />
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <p className="font-serif text-base text-foreground">Reglas del Módulo</p>
                </div>
                <div className="p-5 space-y-3">
                  {["El ternero debe registrarse dentro de las 2 horas posteriores al nacimiento",
                    "Debe pasar a Guachera en menos de 48 horas desde el nacimiento",
                    "Si supera las 48 horas, se genera alerta CRITICAL al veterinario",
                    "El partero puede editar solo dentro de las 24 horas de creada la ficha"
                  ].map((rule, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/30 mt-1.5 flex-shrink-0" />
                      <span>{rule}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ═══ GUACHERA ═══ */}
          {adminArea === "guachera" && (
            <>
              {/* Admin export/import toggle button */}
              {!adminGuacheraExport && (
                <div className="flex items-center justify-end mb-4">
                  <button
                    onClick={() => setAdminGuacheraExport(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
                  >
                    <Download size={14} /> Exportar / Importar
                  </button>
                </div>
              )}

              {adminGuacheraExport ? (
                /* ── Admin Export / Import View ── */
                <div className="max-w-5xl mx-auto">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div>
                      <h2 className="font-serif text-xl text-foreground">Exportar / Importar — Guachera</h2>
                      <p className="text-sm text-muted-foreground mt-0.5">Exportar deslechados como JSON o importar historiales</p>
                    </div>
                    <button
                      onClick={() => setAdminGuacheraExport(false)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all"
                    >
                      <ArrowLeft size={14} /> Volver a Guachera
                    </button>
                  </div>

                  {/* Export Section */}
                  {(() => {
                    const deslechados = serverTerneros.filter(t => t.estadoPreparto === "INGRESADO" && t.etapaActual && isDeslechado(t.etapaActual));
                    return (
                      <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
                        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                          <div>
                            <h3 className="font-serif text-base text-foreground">Exportar Deslechados</h3>
                            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                              Los animales en etapa DESLECHADA / DESLECHADO pueden exportarse como JSON
                            </p>
                          </div>
                          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                            {deslechados.length} deslechado{deslechados.length !== 1 ? "s" : ""}
                          </span>
                        </div>
                        {deslechados.length === 0 ? (
                          <div className="px-5 py-12 text-center text-muted-foreground text-sm">
                            <Download size={28} className="mx-auto text-muted-foreground/50 mb-3" />
                            <p>No hay animales en etapa DESLECHADA o DESLECHADO.</p>
                          </div>
                        ) : (
                          <>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-muted border-b border-border">
                                    {["Identificación", "Sexo", "Ingreso", "Días", "Etapa", "Exportar"].map(h => (
                                      <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {deslechadosPage.items.map(t => (
                                    <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                                      <td className="px-4 py-3">
                                        <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(t)}</p>
                                        {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">Btn {formatAnimalId(t.botonIdentificatorio)}</p>}
                                      </td>
                                      <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? fmtShort(t.fechaIngresoGuachera) : "—"}</td>
                                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? `${diasEnGuachera(t.fechaIngresoGuachera)}d` : "—"}</td>
                                      <td className="px-4 py-3"><StageBadge etapa={t.etapaActual!} /></td>
                                      <td className="px-4 py-3">
                                        <button
                                          onClick={() => exportarDeslechado(t)}
                                          className="tap-target gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200 transition-all whitespace-nowrap"
                                        >
                                          <Download size={11} /> Exportar
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div className="px-5">
                              <Pagination page={deslechadosPage} onPageChange={deslechadosPage.setPage} />
                            </div>
                            <div className="px-5 py-4 border-t border-border flex items-center justify-between">
                              <p className="font-mono text-xs text-muted-foreground">
                                Exportación incluye datos del animal, etapas y pesos
                              </p>
                              <button
                                onClick={exportarTodosDeslechados}
                                className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
                              >
                                <Download size={14} /> Exportar Todos ({deslechados.length})
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {/* Import Section */}
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-border">
                      <h3 className="font-serif text-base text-foreground">Importar Historial</h3>
                      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                        Seleccione un archivo JSON exportado previamente
                      </p>
                    </div>
                    <div className="p-5">
                      <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
                        <input
                          type="file"
                          accept=".json"
                          onChange={handleImport}
                          className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer file:cursor-pointer"
                        />
                        <p className="font-mono text-xs text-muted-foreground mt-3">Solo archivos .json con formato de exportación de Databovis</p>
                      </div>

                      {importError && (
                        <div className="mt-4 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                          <AlertTriangle size={16} className="text-red-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-semibold text-red-800">Error de importación</p>
                            <p className="text-sm text-red-700 mt-0.5">{importError}</p>
                          </div>
                        </div>
                      )}

                      {importedData && (
                        <>
                          <div className="mt-5">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <h4 className="font-serif text-base text-foreground">Datos Importados</h4>
                                <span className="font-mono text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">
                                  {importedData.animales.length} animal{importedData.animales.length !== 1 ? "es" : ""}
                                </span>
                              </div>
                              <button
                                onClick={() => downloadImportTxt(importedData)}
                                className="flex items-center gap-2 px-4 py-2 bg-card border border-border text-foreground rounded-xl text-sm font-medium hover:bg-muted transition-all"
                              >
                                <FileText size={14} /> Descargar como TXT
                              </button>
                            </div>
                            <div className="overflow-x-auto border border-border rounded-xl">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-muted border-b border-border">
                                    {["ID Interno", "Caravana", "Sexo", "Nacimiento", "Ingreso", "Etapa Egreso", "Fecha Egreso"].map(h => (
                                      <th key={h} className="text-left px-3 py-2.5 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {importedPage.items.map((a: any, i: number) => (
                                    <tr key={i} className="hover:bg-muted/50 transition-colors">
                                      <td className="px-3 py-2.5 font-semibold text-foreground text-xs">{a.id_interno}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{formatAnimalId(a.senasa_caravana)}</td>
                                      <td className="px-3 py-2.5 text-xs text-muted-foreground">{a.sexo}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_nacimiento}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_ingreso_guachera || "—"}</td>
                                      <td className="px-3 py-2.5 text-xs">{a.etapa_egreso}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_egreso}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <Pagination page={importedPage} onPageChange={importedPage.setPage} />
                          </div>
                          <div className="mt-4 pt-4 border-t border-border flex items-center gap-3">
                            <button
                              onClick={() => { setImportedData(null); setImportError(null); }}
                              className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-medium hover:bg-muted transition-all"
                            >
                              Limpiar
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
                {[
                  { label: "Ingresados", value: ingresados.length, sub: "terneros en guachera", border: "border-blue-300", accent: <Home size={18} className="text-blue-600" /> },
                  { label: "Tiempo Promedio", value: guacheraReport.averageStayDays === null ? "—" : String(guacheraReport.averageStayDays), sub: guacheraReport.averageStayDays === null ? "sin egresos este mes" : "días de permanencia de los egresados del mes", suffix: guacheraReport.averageStayDays === null ? undefined : "días", border: "border-primary/25", accent: <Calendar size={18} className="text-primary" /> },
                  { label: "Egresaron este mes", value: guacheraReport.exitedThisMonth, sub: "terneros que salieron de guachera", suffix: undefined, border: "border-border", accent: <TrendingDown size={18} className="text-muted-foreground" aria-hidden="true" /> },
                ].map(({ label, value, sub, border, accent, suffix }) => (
                  <div key={label} className={`bg-card border-2 ${border} rounded-xl p-5`}>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm font-medium text-muted-foreground leading-snug">{label}</p>
                      {accent}
                    </div>
                    <p className="font-serif text-5xl text-foreground leading-none">{value}{suffix ? <span className="text-2xl text-muted-foreground ml-1">{suffix}</span> : ""}</p>
                    <p className="text-xs font-medium text-muted-foreground mt-3">{sub}</p>
                  </div>
                ))}
              </div>

              {/* Admin Capacity Config */}
              <details className="bg-card border border-border rounded-xl overflow-hidden">
                <summary className="px-5 py-3 border-b border-border cursor-pointer hover:bg-muted transition-colors flex items-center gap-2 text-sm font-medium text-foreground">
                  <Settings size={14} /> Configurar Capacidad
                </summary>
                <div className="p-5 space-y-4">
                  <div className="flex items-end gap-4">
                    <div className="flex-1">
                      <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Jaulas (máx)</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={jaulasCapacidad}
                        onChange={e => setJaulasCapacidad(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Corrales (máx)</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={corralesCapacidad}
                        onChange={e => setCorralesCapacidad(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Terneros x Corral</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={corralesTernerosPorGrupo}
                        onChange={e => setCorralesTernerosPorGrupo(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">Los cambios se aplican inmediatamente. La capacidad configurada se usa para calcular ocupación y alertas.</p>
                </div>
              </details>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <p className="font-serif text-base text-foreground">Estado de Calostro</p>
                  <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                    {colostrumTotal} {colostrumTotal === 1 ? "ternero" : "terneros"} en guachera
                  </p>
                </div>
                <div className="p-5 space-y-4">
                  {colostrumTotal === 0 ? (
                    <p className="text-sm text-muted-foreground">No hay terneros en guachera.</p>
                  ) : (
                    <>
                      <div className="flex items-center gap-6 text-sm flex-wrap">
                        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-emerald-500 flex-shrink-0" aria-hidden="true" /><span className="font-medium text-emerald-800">Calostrados: {guacheraReport.colostrum.given} ({colostrumPct(guacheraReport.colostrum.given)} %)</span></span>
                        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-amber-400 flex-shrink-0" aria-hidden="true" /><span className="font-medium text-amber-800">Sin calostrado registrado: {guacheraReport.colostrum.notGiven} ({colostrumPct(guacheraReport.colostrum.notGiven)} %)</span></span>
                      </div>
                      <div className="h-4 bg-muted rounded-full overflow-hidden flex" aria-hidden="true">
                        <div className="bg-emerald-500 h-full" style={{ width: `${colostrumPct(guacheraReport.colostrum.given)}%` }} />
                        <div className="bg-amber-400 h-full" style={{ width: `${colostrumPct(guacheraReport.colostrum.notGiven)}%` }} />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
          )}

          {/* ═══ FEEDLOT / TAMBO ═══ */}
          {(adminArea === "feedlot" || adminArea === "tambo") && (
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-5">
                {adminArea === "feedlot" ? <TrendingUp size={28} className="text-muted-foreground" /> : <Droplets size={28} className="text-muted-foreground" />}
              </div>
              <h2 className="font-serif text-2xl text-foreground mb-2">
                {adminArea === "feedlot" ? "Feedlot / Engorde" : "Tambo / Producción Lechera"}
              </h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                Este módulo estará disponible en la próxima fase del desarrollo.
                {adminArea === "feedlot"
                  ? " Incluirá seguimiento de engorde, gestión de lotes y exportación a SENASA."
                  : " Incluirá control de producción lechera, servicios, preñez y lactancia."}
              </p>
              <div className="mt-6 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-700">
                <Clock size={12} /> Próximamente
              </div>
            </div>
          )}



        </main>
      </div>
    </DashboardLayout>
  );
}
