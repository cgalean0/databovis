import { useState } from "react";

// Shared types
import type {
  Ternero,
  PesosGuachera,
} from "../types";

// Shared data
import {
  SEED,
} from "../data/seed";

// Shared hooks
import { useAuth } from "../hooks/useAuth";
import { useNavigation } from "../hooks/useNavigation";

// Pre-parto module
import {
  ParteroDashboard,
  ParteroForm,
  VetDetail,
  usePrePartoState,
} from "../modules/preparto";

// Vet combined view (renders both preparto and guachera sub-views)
import VetDashboard from "./views/VetDashboard";

// Guachera module
import {
  useGuacheraState,
} from "../modules/guachera";

// Admin module
import {
  AdminDashboard,
  AdminReport,
} from "../modules/admin";

export default function App() {
  // ── Auth & Navigation hooks ──────────────────────────────────
  const {
    currentUser,
    loginEmail,
    setLoginEmail,
    loginPwd,
    setLoginPwd,
    loginErr,
    view,
    setView,
    login,
    logout,
  } = useAuth();

  const {
    vetArea,
    setVetArea,
    adminArea,
    setAdminArea,
    guacheraView,
    setGuacheraView,
    guacheraOverviewView,
    setGuacheraOverviewView,
    overviewFilterEtapa,
    setOverviewFilterEtapa,
    overviewFilterSexo,
    setOverviewFilterSexo,
    adminChartPeriod,
    setAdminChartPeriod,
    adminGuacheraExport,
    setAdminGuacheraExport,
  } = useNavigation();

  // ── Remaining App-level state ─────────────────────────────────
  // serverTerneros = synced data visible to everyone (vet sees only this)
  const [serverTerneros, setServerTerneros] = useState<Ternero[]>(SEED);
  // pendingTerneros = saved locally while offline, not yet visible to vet
  const [pendingTerneros, setPendingTerneros] = useState<Ternero[]>([]);
  const [selected, setSelected] = useState<Ternero | null>(null);
  const [pesosGuachera, setPesosGuachera] = useState<PesosGuachera[]>([]);

  // ── Pre-parto module hook ─────────────────────────────────────
  const preParto = usePrePartoState({
    serverTerneros,
    setServerTerneros,
    pendingTerneros,
    setPendingTerneros,
    currentUser,
    setView,
    setSelected,
  });

  function vetAction(id: string, action: "LISTO" | "NO_LISTO" | "INGRESADO", pesoIngreso?: number) {
    const patch: Partial<Ternero> = {
      estadoPreparto: action,
      ...(action === "INGRESADO" ? { fechaIngresoGuachera: new Date().toISOString() } : {}),
    };
    let updatedSelected: Ternero | null = null;
    setServerTerneros(prev => prev.map(t => {
      if (t.id !== id) return t;
      const updated: Ternero = { ...t, ...patch };
      // Save weight on ingresado for females
      if (action === "INGRESADO" && t.sexo === "H" && pesoIngreso !== undefined && !isNaN(pesoIngreso)) {
        setPesosGuachera(prev => [...prev, {
          terneroId: id,
          pesoIngreso,
          pesoPreDesleche: null,
          fechaIngreso: new Date().toISOString(),
          fechaPreDesleche: null,
        }]);
      }
      updatedSelected = updated;
      return updated;
    }));
    setSelected(prev => prev?.id === id && updatedSelected ? { ...prev, ...updatedSelected } : prev);
  }

  // ── Guachera module hook ──────────────────────────────────────
  const guachera = useGuacheraState({
    serverTerneros,
    setServerTerneros,
    selected,
    setSelected,
    pesosGuachera,
    setPesosGuachera,
    currentUser,
    setView,
    vetAction,
  });

  // Destructure guachera state so JSX references stay unchanged
  const {
    confirmChange, setConfirmChange,
    jaulasCapacidad, setJaulasCapacidad,
    corralesCapacidad, setCorralesCapacidad,
    corralesTernerosPorGrupo, setCorralesTernerosPorGrupo,
    atrasados, setAtrasados,
    registrosLeche, setRegistrosLeche,
    exportSeleccion, setExportSeleccion,
    exportSexFilter, setExportSexFilter,
    importedData, setImportedData,
    importError, setImportError,
    showFaltantes, setShowFaltantes,
    litrosMananaTemp, setLitrosMananaTemp,
    litrosMananaHora, setLitrosMananaHora,
    litrosMananaBrix, setLitrosMananaBrix,
    litrosTardeTemp, setLitrosTardeTemp,
    litrosTardeHora, setLitrosTardeHora,
    litrosTardeBrix, setLitrosTardeBrix,
    stock, setStock,
    stockEditItem, setStockEditItem,
    showNuevoStock, setShowNuevoStock,
    deleteStockConfirm, setDeleteStockConfirm,
    productos, setProductos,
    movimientosFarmacia, setMovimientosFarmacia,
    farmaciaView, setFarmaciaView,
    selectedProducto, setSelectedProducto,
    farmaciaSearch, setFarmaciaSearch,
    farmaciaCategoriaFiltro, setFarmaciaCategoriaFiltro,
    farmaciaEstadoFiltro, setFarmaciaEstadoFiltro,
    showNuevoProducto, setShowNuevoProducto,
    showMovimiento, setShowMovimiento,
    showFaltantesFarmacia, setShowFaltantesFarmacia,
    editarProducto, setEditarProducto,
    ingresados,
    jaulasOcupadas,
    corralesOcupados,
    exportarDeslechado,
    exportarTodosDeslechados,
    exportarSeleccionados,
    handleImport,
  } = guachera;

  // ── LOGIN ─────────────────────────────────────────────────────
  if (view === "login") {
    return (
      <div className="min-h-screen flex font-sans">
        <div
          className="hidden lg:flex lg:w-[45%] relative flex-col justify-between p-12"
          style={{ backgroundImage: "url('/assets/becerro-blanco-negro-sentado-suelo-hierba-verde.jpg')", backgroundSize: "cover", backgroundPosition: "center" }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#1E180F]/70 via-primary/70 to-primary/80" />
          <div className="relative z-10 flex flex-col gap-2">
            <p className="font-mono text-sm tracking-[0.25em] text-primary-foreground/50 uppercase">Sistema de Gestión Bovina</p>
            <h1 className="font-serif text-6xl font-bold text-primary-foreground leading-[1.1] mt-2">
              Guachera<br />Digital
            </h1>
            <p className="text-primary-foreground/65 text-base max-w-xs mt-4 leading-relaxed">
              Registro en campo sin conexión. Revisión veterinaria en tiempo real. Gestión completa de guachera.
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-6">
            <div className="h-px flex-1 bg-primary-foreground/20" />
            <p className="font-mono text-xs tracking-widest text-primary-foreground/35 uppercase">MVP · Demo 2026</p>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center bg-background p-8">
          <div className="w-full max-w-sm">
            <div className="mb-10">
              <p className="font-mono text-sm tracking-[0.2em] text-muted-foreground uppercase mb-2">Acceso al sistema</p>
              <h2 className="font-serif text-4xl font-bold text-foreground">Iniciar Sesión</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && login()}
                  placeholder="usuario@campo.com"
                  className="w-full px-4 py-3 bg-card border border-border rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Contraseña</label>
                <input
                  type="password"
                  value={loginPwd}
                  onChange={e => setLoginPwd(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && login()}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-card border border-border rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all"
                />
              </div>
              {loginErr && <p className="text-red-700 text-sm font-medium">{loginErr}</p>}
              <button
                onClick={login}
                className="w-full bg-primary text-primary-foreground py-3.5 rounded-lg font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all mt-1"
              >
                Iniciar Sesión
              </button>
            </div>

            <div className="mt-8 p-4 bg-card border border-border rounded-xl">
              <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest mb-2">Credenciales de demo</p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-foreground">partero@campo.com</span>
                  <span className="font-mono text-xs text-muted-foreground">demo123</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-foreground">veterinario@campo.com</span>
                  <span className="font-mono text-xs text-muted-foreground">demo123</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-foreground">admin@campo.com</span>
                  <span className="font-mono text-xs text-muted-foreground">demo123</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── PARTERO DASHBOARD ─────────────────────────────────────────
  if (view === "partero-dashboard") {
    return (
      <ParteroDashboard
        currentUser={currentUser}
        mine={preParto.mine}
        pendingTerneros={pendingTerneros}
        offline={preParto.offline}
        syncing={preParto.syncing}
        onToggleOffline={preParto.toggleOffline}
        onLogout={logout}
        onEdit={preParto.handleEdit}
        onMarkAsListo={preParto.parteroMarkAsListo}
        onNewTernero={() => setView("partero-form")}
      />
    );
  }

  // ── PARTERO FORM ──────────────────────────────────────────────
  if (view === "partero-form") {
    return (
      <ParteroForm
        editingTernero={preParto.editingTernero}
        offline={preParto.offline}
        onSave={preParto.handleFormSave}
        onCancel={preParto.handleCancelForm}
      />
    );
  }

  // ── VET DASHBOARD ─────────────────────────────────────────────
  if (view === "vet-dashboard") {
    return (
      <VetDashboard
        currentUser={currentUser}
        logout={logout}
        vetArea={vetArea}
        setVetArea={setVetArea}
        guacheraView={guacheraView}
        setGuacheraView={setGuacheraView}
        guacheraOverviewView={guacheraOverviewView}
        setGuacheraOverviewView={setGuacheraOverviewView}
        overviewFilterEtapa={overviewFilterEtapa}
        setOverviewFilterEtapa={setOverviewFilterEtapa}
        overviewFilterSexo={overviewFilterSexo}
        setOverviewFilterSexo={setOverviewFilterSexo}
        preParto={preParto}
        serverTernerosCount={serverTerneros.length}
        vetAction={vetAction}
        ingresados={ingresados}
        confirmChange={confirmChange}
        setConfirmChange={setConfirmChange}
        currentUserGuachera={currentUser}
        setServerTerneros={setServerTerneros}
        setSelected={setSelected}
        jaulasOcupadas={jaulasOcupadas}
        jaulasCapacidad={jaulasCapacidad}
        setJaulasCapacidad={setJaulasCapacidad}
        corralesOcupados={corralesOcupados}
        corralesCapacidad={corralesCapacidad}
        corralesTernerosPorGrupo={corralesTernerosPorGrupo}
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
        stock={stock}
        setStock={setStock}
        showNuevoStock={showNuevoStock}
        setShowNuevoStock={setShowNuevoStock}
        showFaltantes={showFaltantes}
        setShowFaltantes={setShowFaltantes}
        stockEditItem={stockEditItem}
        setStockEditItem={setStockEditItem}
        deleteStockConfirm={deleteStockConfirm}
        setDeleteStockConfirm={setDeleteStockConfirm}
        productos={productos}
        setProductos={setProductos}
        movimientosFarmacia={movimientosFarmacia}
        setMovimientosFarmacia={setMovimientosFarmacia}
        farmaciaView={farmaciaView}
        setFarmaciaView={setFarmaciaView}
        selectedProducto={selectedProducto}
        setSelectedProducto={setSelectedProducto}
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
      />
    );
  }

  // ── VET DETAIL ────────────────────────────────────────────────
  if (view === "vet-detail" && selected) {
    return (
      <VetDetail
        selected={selected}
        onBack={() => setView("vet-dashboard")}
        onVetAction={vetAction}
        ingresoPesoModal={preParto.ingresoPesoModal}
        setIngresoPesoModal={preParto.setIngresoPesoModal}
      />
    );
  }

  // ── ADMIN DASHBOARD ───────────────────────────────────────────
  if (view === "admin-dashboard") {
    return (
      <AdminDashboard
        currentUser={currentUser}
        logout={logout}
        setView={setView}
        adminArea={adminArea}
        setAdminArea={setAdminArea}
        adminChartPeriod={adminChartPeriod}
        setAdminChartPeriod={setAdminChartPeriod}
        adminGuacheraExport={adminGuacheraExport}
        setAdminGuacheraExport={setAdminGuacheraExport}
        serverTerneros={serverTerneros}
        ingresados={ingresados}
        jaulasOcupadas={jaulasOcupadas}
        jaulasCapacidad={jaulasCapacidad}
        setJaulasCapacidad={setJaulasCapacidad}
        corralesOcupados={corralesOcupados}
        corralesCapacidad={corralesCapacidad}
        setCorralesCapacidad={setCorralesCapacidad}
        corralesTernerosPorGrupo={corralesTernerosPorGrupo}
        setCorralesTernerosPorGrupo={setCorralesTernerosPorGrupo}
        exportarDeslechado={exportarDeslechado}
        exportarTodosDeslechados={exportarTodosDeslechados}
        handleImport={handleImport}
        importedData={importedData}
        setImportedData={setImportedData}
        importError={importError}
        setImportError={setImportError}
      />
    );
  }

  // ── ADMIN REPORT (PDF Preview) ─────────────────────────────────
  if (view === "admin-report") {
    return (
      <AdminReport
        currentUser={currentUser}
        setView={setView}
        ingresados={ingresados}
      />
    );
  }

  return null;
}
