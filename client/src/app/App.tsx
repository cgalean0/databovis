import { useCallback, useEffect, useState } from "react";
import { listCalves, registerCalf, registerDeath, type CalfSummary, type CalfResponse } from "../api/calves";
import { ApiRequestError } from "../api/calves";
import { toTernero as toTerneroFromCalf } from "../api/adapters";
import type { PrePartoFormData } from "../modules/preparto/components/PrePartoForm";
import DeathFormModal from "../modules/preparto/components/DeathFormModal";
import { isBackendId } from "../utils/ids";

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
  useTransferQueue,
} from "../modules/guachera";

// Admin module
import {
  AdminDashboard,
  AdminReport,
} from "../modules/admin";

export default function App() {
  // ── Auth & Navigation hooks ──────────────────────────────────
  const { currentUser, view, setView, switchRole } = useAuth();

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
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savingDeath, setSavingDeath] = useState(false);
  const [deathError, setDeathError] = useState<string | null>(null);
  const [deathTarget, setDeathTarget] = useState<Ternero | null>(null);

  // One translator for every backend calf. The status decides which screen the
  // ternero belongs to, so it cannot be hard-coded here.
  function toTernero(
    calf: CalfSummary,
    estado: "EN_PREPARTO" | "INGRESADO"
  ): Ternero {
    return {
      id: calf.id,
      senasaId: calf.senasaId,
      botonIdentificatorio: "",
      caravana: calf.caravana ?? "",
      fechaNacimiento: calf.birthDateTime,
      horaParto: calf.birthDateTime.slice(11, 16),
      tipoParto: "",
      vacaMadre: "",
      peso: calf.weightKg ?? 0,
      sexo: calf.sex === "H" ? "H" : "M",
      estadoGeneral: "Estable",
      colorMucosas: "Rosado",
      reflejoSuccion: "Normal",
      dificultadRespiratoria: false,
      debilidad: false,
      malformaciones: false,
      partoDistocico: false,
      calostrado: false,
      calidadCalostro: "",
      horaCalostrado: "",
      tratamientosPreparto: [],
      seParaNormal: true,
      dificultadesPararse: "",
      estadoPreparto: estado,
      fechaIngresoGuachera: calf.admittedAt ?? undefined,
      creadoPor: "",
      fechaCreacion: calf.birthDateTime,
    };
  }

  async function refreshPreparto() {
    try {
      const calves = await listCalves("EN_PREPARTO");
      const ordered = [...calves].sort((a, b) => a.birthDateTime.localeCompare(b.birthDateTime));
      setServerTerneros((prev) => {
        const others = prev.filter((t) => t.estadoPreparto !== "EN_PREPARTO");
        return [...ordered.map((c) => toTernero(c, "EN_PREPARTO")), ...others];
      });
    } catch {
      // Keep current state if backend is unavailable.
    }
  }

  // Guachera is additive: the seed terneros stay because the backend has no
  // admission step in the client yet, and they are the only ones that fill the
  // stage columns. Only the rows this function brought last time are replaced.
  async function refreshGuachera() {
    try {
      const calves = await listCalves("EN_GUACHERA");
      const ordered = [...calves].sort((a, b) =>
        (a.admittedAt ?? "").localeCompare(b.admittedAt ?? "")
      );
      setServerTerneros((prev) => [
        ...prev.filter(
          (t) => !(t.estadoPreparto === "INGRESADO" && isBackendId(t.id))
        ),
        ...ordered.map((c) => toTernero(c, "INGRESADO")),
      ]);
    } catch {
      // Keep current state if backend is unavailable.
    }
  }

  useEffect(() => {
    void refreshPreparto();
    void refreshGuachera();
  }, []);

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

  async function handleSavePreparto(data: PrePartoFormData) {
    setSaving(true);
    setSaveError(null);
    try {
      await registerCalf({
        ...data,
        createdBy: currentUser?.email ?? "",
      });
      await refreshPreparto();
      setView("partero-dashboard");
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setSaveError(error.message);
      } else {
        setSaveError("No se pudo conectar con el servidor.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRegisterDeath(
    id: string,
    at: string,
    cause: string
  ): Promise<boolean> {
    setSavingDeath(true);
    setDeathError(null);
    try {
      await registerDeath(id, {
        at,
        cause,
        performedBy: currentUser?.email ?? "",
      });
      await Promise.all([refreshPreparto(), refreshGuachera()]);
      setSelected((prev) => (prev && prev.id === id ? null : prev));
      return true;
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setDeathError(error.message);
      } else {
        setDeathError("No se pudo conectar con el servidor.");
      }
      return false;
    } finally {
      setSavingDeath(false);
    }
  }

  function openDeathForm(t: Ternero) {
    setDeathError(null);
    setDeathTarget(t);
  }

  async function confirmDeath(at: string, cause: string) {
    if (!deathTarget) return;
    const saved = await handleRegisterDeath(deathTarget.id, at, cause);
    if (saved) setDeathTarget(null);
  }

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

  // ── Traslado / alta en Guachera (feature 004) ─────────────────
  // Upsert the admitted calf by its canonical id so the Guachera panel shows it
  // without another GET. The adapter makes EN_GUACHERA look like INGRESADO.
  const handleAdmitted = useCallback((calf: CalfResponse) => {
    const ternero = toTerneroFromCalf(calf);
    setServerTerneros((prev) => {
      if (prev.some((t) => t.id === ternero.id)) {
        return prev.map((t) => (t.id === ternero.id ? { ...t, ...ternero } : t));
      }
      return [ternero, ...prev];
    });
    setSelected((prev) => (prev && prev.id === ternero.id ? { ...prev, ...ternero } : prev));
  }, []);

  const transferQueue = useTransferQueue({ onAdmitted: handleAdmitted });

  // ── PARTERO DASHBOARD ─────────────────────────────────────────
  if (view === "partero-dashboard") {
    return (
      <>
        <ParteroDashboard
          currentUser={currentUser}
          mine={preParto.mine}
          pendingTerneros={pendingTerneros}
          offline={preParto.offline}
          syncing={preParto.syncing}
          onToggleOffline={preParto.toggleOffline}
          onSwitchRole={switchRole}
          onMarkAsListo={preParto.parteroMarkAsListo}
          onNewTernero={() => setView("partero-form")}
          onRequestDeath={openDeathForm}
        />
        {deathTarget && (
          <DeathFormModal
            ternero={deathTarget}
            saving={savingDeath}
            error={deathError}
            onConfirm={confirmDeath}
            onCancel={() => {
              setDeathTarget(null);
              setDeathError(null);
            }}
          />
        )}
      </>
    );
  }

  // ── PARTERO FORM ──────────────────────────────────────────────
  if (view === "partero-form") {
    return (
      <ParteroForm
        editingTernero={preParto.editingTernero}
        offline={preParto.offline}
        submitting={saving}
        submitError={saveError}
        onSave={handleSavePreparto}
        onCancel={() => {
          setSaveError(null);
          preParto.handleCancelForm();
        }}
      />
    );
  }

  // ── VET DASHBOARD ─────────────────────────────────────────────
  if (view === "vet-dashboard") {
    return (
      <>
      <VetDashboard
        currentUser={currentUser}
        onSwitchRole={switchRole}
        transferQueue={transferQueue}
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
        onRequestDeath={openDeathForm}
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
        {deathTarget && (
          <DeathFormModal
            ternero={deathTarget}
            saving={savingDeath}
            error={deathError}
            onConfirm={confirmDeath}
            onCancel={() => {
              setDeathTarget(null);
              setDeathError(null);
            }}
          />
        )}
      </>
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
        onSwitchRole={switchRole}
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
