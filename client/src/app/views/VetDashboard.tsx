import HistorialClinico from "../../modules/guachera/components/HistorialClinico";
import {
  CheckCircle, Clock, AlertTriangle, Home, Heart,
  FileText, ShieldCheck,
} from "lucide-react";

import type {
  Ternero,
  Rol,
  RegistroLeche,
  StockItem,
  ProductoFarmacia,
  MovimientoFarmacia,
} from "../../types";
import RoleSwitcher from "../components/RoleSwitcher";
import { usePrePartoState } from "../../modules/preparto/hooks/usePrePartoState";

// Guachera module
import {
  GuacheraTransferQueue,
  GuacheraOverview,
  GuacheraEtapas,
  GuacheraLitros,
  GuacheraReportes,
  GuacheraFarmacia,
  GuacheraStock,
} from "../../modules/guachera";
import type { UseTransferQueueReturn, ExitReadiness } from "../../modules/guachera";

interface VetDashboardProps {
  currentUser: { email: string; nombre: string } | null;
  onSwitchRole: (rol: Rol) => void;

  // Navigation
  vetArea: "ingresos" | "guachera" | "historial-clinico" | "alertas" | "reportes";
  setVetArea: (v: "ingresos" | "guachera" | "historial-clinico" | "alertas" | "reportes") => void;
  guacheraView: "panel" | "gestion-etapas" | "litros" | "stock" | "exportar" | "farmacia";
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "stock" | "exportar" | "farmacia") => void;
  guacheraOverviewView: "etapa" | "semana";
  setGuacheraOverviewView: (v: "etapa" | "semana") => void;
  overviewFilterEtapa: string;
  setOverviewFilterEtapa: (v: string) => void;
  overviewFilterSexo: string;
  setOverviewFilterSexo: (v: string) => void;

  // Pre-parto derived data
  preParto: ReturnType<typeof usePrePartoState>;
  transferQueue: UseTransferQueueReturn;
  serverTernerosCount: number;
  vetAction: (id: string, action: "LISTO" | "NO_LISTO" | "INGRESADO", pesoIngreso?: number) => void;

  // Guachera state
  ingresados: Ternero[];
  confirmChange: { ternero: Ternero; desde: string | null | undefined; hasta: string } | null;
  setConfirmChange: (v: { ternero: Ternero; desde: string | null | undefined; hasta: string } | null) => void;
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
  stock: StockItem[];
  setStock: (v: StockItem[]) => void;
  showNuevoStock: boolean;
  setShowNuevoStock: (v: boolean) => void;
  showFaltantes: boolean;
  setShowFaltantes: (v: boolean) => void;
  stockEditItem: StockItem | null;
  setStockEditItem: (v: StockItem | null) => void;
  deleteStockConfirm: string | null;
  setDeleteStockConfirm: (v: string | null) => void;
  productos: ProductoFarmacia[];
  setProductos: (v: ProductoFarmacia[]) => void;
  movimientosFarmacia: MovimientoFarmacia[];
  setMovimientosFarmacia: (v: MovimientoFarmacia[]) => void;
  farmaciaView: "dashboard" | "lista" | "producto";
  setFarmaciaView: (v: "dashboard" | "lista" | "producto") => void;
  selectedProducto: ProductoFarmacia | null;
  setSelectedProducto: (v: ProductoFarmacia | null) => void;
  farmaciaSearch: string;
  setFarmaciaSearch: (v: string) => void;
  farmaciaCategoriaFiltro: string;
  setFarmaciaCategoriaFiltro: (v: string) => void;
  farmaciaEstadoFiltro: string;
  setFarmaciaEstadoFiltro: (v: string) => void;
  showNuevoProducto: boolean;
  setShowNuevoProducto: (v: boolean) => void;
  showMovimiento: boolean;
  setShowMovimiento: (v: boolean) => void;
  showFaltantesFarmacia: boolean;
  setShowFaltantesFarmacia: (v: boolean) => void;
  editarProducto: ProductoFarmacia | null;
  setEditarProducto: (v: ProductoFarmacia | null) => void;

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
  overviewFilterEtapa,
  setOverviewFilterEtapa,
  overviewFilterSexo,
  setOverviewFilterSexo,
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
  stock,
  setStock,
  showNuevoStock,
  setShowNuevoStock,
  showFaltantes,
  setShowFaltantes,
  stockEditItem,
  setStockEditItem,
  deleteStockConfirm,
  setDeleteStockConfirm,
  productos,
  setProductos,
  movimientosFarmacia,
  setMovimientosFarmacia,
  farmaciaView,
  setFarmaciaView,
  selectedProducto,
  setSelectedProducto,
  farmaciaSearch,
  setFarmaciaSearch,
  farmaciaCategoriaFiltro,
  setFarmaciaCategoriaFiltro,
  farmaciaEstadoFiltro,
  setFarmaciaEstadoFiltro,
  showNuevoProducto,
  setShowNuevoProducto,
  showMovimiento,
  setShowMovimiento,
  showFaltantesFarmacia,
  setShowFaltantesFarmacia,
  editarProducto,
  setEditarProducto,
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
    { id: "ingresos" as const, label: "Ingresos Futuros", icon: CheckCircle, count: transferQueue.calves.length },
    { id: "guachera" as const, label: "Guachera", icon: Home, count: ingresados.length },
    { id: "historial-clinico" as const, label: "Historial Clínico", icon: Heart, count: null },
    { id: "alertas" as const, label: "Alertas Clínicas", icon: AlertTriangle, count: 0, coming: true },
    { id: "reportes" as const, label: "Reportes", icon: FileText, count: null, coming: true },
  ];

  return (
    <div className="h-screen bg-background font-sans flex flex-col">
      <RoleSwitcher active="VETERINARIO" onChange={onSwitchRole} />
      <div className="flex-1 min-h-0 flex">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 bg-[#1A3010] h-full sticky top-0 self-start flex flex-col min-h-0">
        <div className="px-4 py-5 border-b border-white/10 flex-shrink-0">
          <p className="font-serif text-lg text-white/90 leading-none">CowControl</p>
          <p className="font-mono text-xs tracking-widest text-white/40 uppercase mt-1">Campo "La Mascota"</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto min-h-0 p-3 space-y-0.5">
          <p className="font-mono text-[11px] tracking-widest text-white/30 uppercase mb-1.5 px-3">Panel Veterinario</p>
          {vetAreas.map(({ id, label, icon: Icon, count, coming }) => (
            <button
              key={id}
              onClick={() => !coming && setVetArea(id)}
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
                <span className={`text-xs font-mono font-bold ${coming ? "text-white/20" : "text-white/50"}`}>{count}</span>
              )}
              {coming && (
                <span className="text-[10px] font-mono tracking-widest text-amber-600/60 uppercase">Pronto</span>
              )}
            </button>
          ))}
        </nav>

        {/* Quick info — fixed */}
        <div className="px-4 py-3 border-t border-white/10 flex-shrink-0">
          <p className="font-mono text-[11px] tracking-widest text-white/30 uppercase mb-2 px-1">Próximos Ingresos</p>
          <div className="space-y-1.5 px-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/50">Listos para ingresar</span>
              <span className="text-sm font-bold text-emerald-400 font-mono">{transferQueue.calves.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/50">Esperando revisión</span>
              <span className="text-sm font-bold text-amber-400 font-mono">{preParto.enRevision.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/50">Ya en guachera</span>
              <span className="text-sm font-bold text-blue-400 font-mono">{ingresados.length}</span>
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
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-6 py-3 flex items-center justify-between sticky top-0 z-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {vetArea === "ingresos" && "Ingresos Futuros"}
              {vetArea === "guachera" && (guacheraView === "gestion-etapas" ? "Gestión de Etapas" : guacheraView === "litros" ? "Sistema de Litros" : guacheraView === "stock" ? "Stock" : guacheraView === "exportar" ? "Exportar / Importar" : guacheraView === "farmacia" ? "Farmacia" : "Gestión de Guachera")}
              {vetArea === "historial-clinico" && "Historial Clínico"}
              {vetArea === "alertas" && "Alertas Clínicas"}
              {vetArea === "reportes" && "Reportes"}
            </p>
            <h1 className="font-serif text-xl text-foreground leading-tight">
              {vetArea === "ingresos" && `${currentUser?.nombre}`}
              {vetArea === "guachera" && (guacheraView === "gestion-etapas" ? "Gestión de Etapas" : guacheraView === "litros" ? "Sistema de Litros" : guacheraView === "stock" ? "Stock" : guacheraView === "exportar" ? "Exportar / Importar" : guacheraView === "farmacia" ? "Farmacia" : "Módulo Guachera")}
              {vetArea === "historial-clinico" && "Historial Clínico"}
              {vetArea === "alertas" && "Alertas Clínicas"}
              {vetArea === "reportes" && "Reportes"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 font-mono text-xs text-emerald-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Conectado
            </span>
          </div>
        </header>

        {/* ── Full-height historial clinico (no padding, no extra scroll) ── */}
        {vetArea === "historial-clinico" ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <HistorialClinico userNombre={currentUser?.nombre ?? ""} userEmail={currentUser?.email ?? ""} ingresadosTerneros={guacheraHistorico} />
          </div>
        ) : (
        <main className="flex-1 overflow-y-auto px-6 py-6">

          {/* ═══ INGRESOS FUTUROS ═══ */}
          {vetArea === "ingresos" && (
            <GuacheraTransferQueue queue={transferQueue} currentUser={currentUser} />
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
                  overviewFilterEtapa={overviewFilterEtapa}
                  setOverviewFilterEtapa={setOverviewFilterEtapa}
                  overviewFilterSexo={overviewFilterSexo}
                  setOverviewFilterSexo={setOverviewFilterSexo}
                  setGuacheraView={setGuacheraView}
                  exitReadiness={exitReadiness}
                  exitReadinessLoading={exitReadinessLoading}
                  exitReadinessError={exitReadinessError}
                  exitingId={exitingId}
                  exitError={exitError}
                  onExit={onExit}
                  onClearExitError={clearExitError}
                />
              )}
              {guacheraView === "gestion-etapas" && (
                <GuacheraEtapas
                  ingresados={ingresados}
                  setGuacheraView={setGuacheraView}
                  confirmChange={confirmChange}
                  setConfirmChange={setConfirmChange}
                  currentUser={currentUserGuachera}
                  setServerTerneros={setServerTerneros}
                  setSelected={setSelected}
                />
              )}
              {guacheraView === "litros" && (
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
              {guacheraView === "exportar" && (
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
              {guacheraView === "farmacia" && (
                <GuacheraFarmacia
                  productos={productos}
                  setProductos={setProductos}
                  movimientosFarmacia={movimientosFarmacia}
                  setMovimientosFarmacia={setMovimientosFarmacia}
                  setGuacheraView={setGuacheraView}
                  farmaciaView={farmaciaView}
                  setFarmaciaView={setFarmaciaView}
                  farmaciaSearch={farmaciaSearch}
                  setFarmaciaSearch={setFarmaciaSearch}
                  farmaciaCategoriaFiltro={farmaciaCategoriaFiltro}
                  setFarmaciaCategoriaFiltro={setFarmaciaCategoriaFiltro}
                  farmaciaEstadoFiltro={farmaciaEstadoFiltro}
                  setFarmaciaEstadoFiltro={setFarmaciaEstadoFiltro}
                  showNuevoProducto={showNuevoProducto}
                  setShowNuevoProducto={setShowNuevoProducto}
                  showMovimiento={showMovimiento}
                  setShowMovimiento={setShowMovimiento}
                  showFaltantesFarmacia={showFaltantesFarmacia}
                  setShowFaltantesFarmacia={setShowFaltantesFarmacia}
                  editarProducto={editarProducto}
                  setEditarProducto={setEditarProducto}
                  selectedProducto={selectedProducto}
                  setSelectedProducto={setSelectedProducto}
                />
              )}
              {guacheraView === "stock" && (
                <GuacheraStock
                  stock={stock}
                  setStock={setStock}
                  setGuacheraView={setGuacheraView}
                  showNuevoStock={showNuevoStock}
                  setShowNuevoStock={setShowNuevoStock}
                  showFaltantes={showFaltantes}
                  setShowFaltantes={setShowFaltantes}
                  stockEditItem={stockEditItem}
                  setStockEditItem={setStockEditItem}
                  deleteStockConfirm={deleteStockConfirm}
                  setDeleteStockConfirm={setDeleteStockConfirm}
                />
              )}
            </>
          )}


          {/* ═══ ALERTAS (placeholder) ═══ */}
          {vetArea === "alertas" && (
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-5">
                <AlertTriangle size={28} className="text-muted-foreground" />
              </div>
              <h2 className="font-serif text-2xl text-foreground mb-2">Alertas Clínicas</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                Central de alertas clínicas. Recibirá notificaciones automáticas sobre terneros con signos de enfermedad, calostro negativo o tiempos de pre-parto excedidos.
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
              <h2 className="font-serif text-2xl text-foreground mb-2">Reportes</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                Reportes de ingresos, egresos, tratamientos y métricas de desempeño del módulo de guachera. Exportación a PDF y Excel.
              </p>
              <div className="mt-6 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-700">
                <Clock size={12} /> Próximamente
              </div>
            </div>
          )}

        </main>
        )}
      </div>
      </div>
    </div>
  );
}
