import { useState, useMemo, useCallback, useEffect } from "react";
import type {
  Ternero,
  EtapaGuachera,
  RegistroLeche,
  PesosGuachera,
  StockItem,
  CategoriaFarmacia,
  UnidadMedida,
  TipoMovimiento,
  ProductoFarmacia,
  MovimientoFarmacia,
} from "../../../types";
import { STOCK_INICIAL, PRODUCTOS_FARMACIA_INICIALES, MOVIMIENTOS_INICIALES } from "../../../data/seed";
import { makeExportAnimal, downloadJSON } from "../../../utils/export";
import {
  ApiRequestError,
  getCalf,
  exitCalf as exitCalfRequest,
} from "../../../api/calves";
import { toTernero } from "../../../api/adapters";

export interface ExitReadiness {
  readyForExit: boolean;
  admittedAt: string;
  exitedAt?: string;
  days: number;
}

function daysSince(admittedAt: string | null): number {
  if (!admittedAt) return 0;
  const admitted = new Date(admittedAt).getTime();
  if (Number.isNaN(admitted)) return 0;
  const diff = Date.now() - admitted;
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export interface UseGuacheraStateParams {
  serverTerneros: Ternero[];
  setServerTerneros: React.Dispatch<React.SetStateAction<Ternero[]>>;
  selected: Ternero | null;
  setSelected: (t: Ternero | null) => void;
  pesosGuachera: PesosGuachera[];
  setPesosGuachera: React.Dispatch<React.SetStateAction<PesosGuachera[]>>;
  currentUser: { email: string; nombre: string } | null;
  setView: (v: string) => void;
  vetAction: (id: string, action: "LISTO" | "NO_LISTO" | "INGRESADO", pesoIngreso?: number) => void;
}

export function useGuacheraState({
  serverTerneros,
  setServerTerneros,
  selected,
  setSelected,
  pesosGuachera,
  setPesosGuachera,
  currentUser,
  setView,
  vetAction,
}: UseGuacheraStateParams) {
  // ── Guachera-specific UI state ────────────────────────────────
  const [confirmChange, setConfirmChange] = useState<{
    ternero: Ternero;
    desde: EtapaGuachera | null | undefined;
    hasta: EtapaGuachera;
  } | null>(null);
  const [expandedHistory, setExpandedHistory] = useState<Set<string>>(new Set());
  const [jaulasCapacidad, setJaulasCapacidad] = useState(2000);
  const [guacheraSearch, setGuacheraSearch] = useState("");
  const [editIdentidad, setEditIdentidad] = useState<Ternero | null>(null);
  const [corralesCapacidad, setCorralesCapacidad] = useState(25);
  const [corralesTernerosPorGrupo, setCorralesTernerosPorGrupo] = useState(12);
  const [atrasados, setAtrasados] = useState<Record<string, number>>({});
  const [registrosLeche, setRegistrosLeche] = useState<RegistroLeche[]>([]);
  const [exportSeleccion, setExportSeleccion] = useState<Set<string>>(new Set());
  const [exportSexFilter, setExportSexFilter] = useState<"todos" | "M" | "H">("todos");
  const [importedData, setImportedData] = useState<any>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [showFaltantes, setShowFaltantes] = useState(false);

  // ── Egreso de Guachera state (feature 005) ────────────────────
  const [exitReadiness, setExitReadiness] = useState<Record<string, ExitReadiness>>({});
  const [exitReadinessLoading, setExitReadinessLoading] = useState(false);
  const [exitReadinessError, setExitReadinessError] = useState<string | null>(null);
  const [exitingId, setExitingId] = useState<string | null>(null);
  const [exitError, setExitError] = useState<string | null>(null);

  // ── Litros form state ─────────────────────────────────────────
  const [litrosMananaTemp, setLitrosMananaTemp] = useState("");
  const [litrosMananaHora, setLitrosMananaHora] = useState("");
  const [litrosMananaBrix, setLitrosMananaBrix] = useState("");
  const [litrosTardeTemp, setLitrosTardeTemp] = useState("");
  const [litrosTardeHora, setLitrosTardeHora] = useState("");
  const [litrosTardeBrix, setLitrosTardeBrix] = useState("");

  // ── Stock state ───────────────────────────────────────────────
  const [stock, setStock] = useState<StockItem[]>(STOCK_INICIAL);
  const [stockEditItem, setStockEditItem] = useState<StockItem | null>(null);
  const [showNuevoStock, setShowNuevoStock] = useState(false);
  const [editStockCompleto, setEditStockCompleto] = useState<StockItem | null>(null);
  const [deleteStockConfirm, setDeleteStockConfirm] = useState<string | null>(null);

  // ── Farmacia state ────────────────────────────────────────────
  const [productos, setProductos] = useState<ProductoFarmacia[]>(PRODUCTOS_FARMACIA_INICIALES);
  const [movimientosFarmacia, setMovimientosFarmacia] = useState<MovimientoFarmacia[]>(MOVIMIENTOS_INICIALES);
  const [farmaciaView, setFarmaciaView] = useState<"dashboard" | "lista" | "producto">("dashboard");
  const [selectedProducto, setSelectedProducto] = useState<ProductoFarmacia | null>(null);
  const [farmaciaSearch, setFarmaciaSearch] = useState("");
  const [farmaciaCategoriaFiltro, setFarmaciaCategoriaFiltro] = useState<CategoriaFarmacia | "todas">("todas");
  const [farmaciaEstadoFiltro, setFarmaciaEstadoFiltro] = useState<"todos" | "ok" | "bajo" | "critico" | "vencido">("todos");
  const [showNuevoProducto, setShowNuevoProducto] = useState(false);
  const [showMovimiento, setShowMovimiento] = useState<{ producto: ProductoFarmacia; tipo: TipoMovimiento } | null>(null);
  const [showFaltantesFarmacia, setShowFaltantesFarmacia] = useState(false);
  const [editarProducto, setEditarProducto] = useState<ProductoFarmacia | null>(null);

  // ── Derived data ──────────────────────────────────────────────
  const ingresados = useMemo(
    () => serverTerneros.filter((t) => t.estadoPreparto === "INGRESADO"),
    [serverTerneros]
  );

  const egresados = useMemo(
    () => serverTerneros.filter((t) => t.estadoPreparto === "EGRESADO"),
    [serverTerneros]
  );

  const guacheraHistorico = useMemo(
    () => [...ingresados, ...egresados],
    [ingresados, egresados]
  );

  const ingresadosKey = useMemo(
    () => ingresados.map((t) => t.id).join("|"),
    [ingresados]
  );

  // ── Exit readiness (bounded N+1 over active calves) ───────────
  // The active list summary has no `readyForExit`, so fetch each active calf's
  // detail. A failing detail must not break the panel: skip that id, keep the
  // rest and surface a non-blocking error.
  useEffect(() => {
    const ids = ingresadosKey ? ingresadosKey.split("|") : [];
    if (ids.length === 0) {
      setExitReadiness({});
      setExitReadinessError(null);
      setExitReadinessLoading(false);
      return;
    }

    let cancelled = false;
    setExitReadinessLoading(true);
    setExitReadinessError(null);

    void Promise.allSettled(ids.map((id) => getCalf(id))).then((results) => {
      if (cancelled) return;
      const next: Record<string, ExitReadiness> = {};
      let failed = 0;
      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          const calf = result.value;
          next[ids[index]] = {
            readyForExit: calf.readyForExit,
            admittedAt: calf.admittedAt ?? "",
            exitedAt: calf.exitedAt ?? undefined,
            days: daysSince(calf.admittedAt),
          };
        } else {
          failed += 1;
        }
      });
      setExitReadiness(next);
      setExitReadinessError(
        failed > 0 ? "No se pudo cargar la readiness de algunos terneros." : null
      );
      setExitReadinessLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [ingresadosKey]);

  const filteredIngresados = useMemo(() => {
    const q = guacheraSearch.toLowerCase().trim();
    if (!q) return ingresados;
    return ingresados.filter((a) => {
      if (a.caravana?.toLowerCase().includes(q)) return true;
      if (a.botonIdentificatorio?.toLowerCase().includes(q)) return true;
      if (a.vacaMadre?.toLowerCase().includes(q)) return true;
      return false;
    });
  }, [ingresados, guacheraSearch]);

  const jaulasOcupadas = useMemo(
    () => ingresados.filter((t) => t.sexo === "H" && t.etapaActual === "JAULAS").length,
    [ingresados]
  );

  const machosEnCorral = useMemo(
    () => ingresados.filter((t) => t.sexo === "M" && t.etapaActual === "CORRAL").length,
    [ingresados]
  );

  const corralesOcupados = useMemo(
    () => (corralesTernerosPorGrupo > 0 ? Math.ceil(machosEnCorral / corralesTernerosPorGrupo) : 0),
    [machosEnCorral, corralesTernerosPorGrupo]
  );

  // ── Handlers ──────────────────────────────────────────────────
  const exportarDeslechado = useCallback(
    (t: Ternero) => {
      const data = {
        version: "1.0",
        fecha_exportacion: new Date().toISOString(),
        area_origen: "Guachera",
        animales: [makeExportAnimal(t, pesosGuachera)],
      };
      downloadJSON(data, `${t.id}-deslechado.json`);
    },
    [pesosGuachera]
  );

  const exportarTodosDeslechados = useCallback(() => {
    const deslechados = serverTerneros.filter(
      (t) => t.estadoPreparto === "INGRESADO" && t.etapaActual && t.etapaActual.startsWith("DESLECH")
    );
    if (deslechados.length === 0) return;
    const data = {
      version: "1.0",
      fecha_exportacion: new Date().toISOString(),
      area_origen: "Guachera",
      animales: deslechados.map((t) => makeExportAnimal(t, pesosGuachera)),
    };
    downloadJSON(data, `deslechados-guachera-${new Date().toISOString().split("T")[0]}.json`);
  }, [serverTerneros, pesosGuachera]);

  const exportarSeleccionados = useCallback(() => {
    const selectedAnimals = serverTerneros.filter((t) => exportSeleccion.has(t.id));
    if (selectedAnimals.length === 0) return;
    const data = {
      version: "1.0",
      fecha_exportacion: new Date().toISOString(),
      area_origen: "Guachera",
      animales: selectedAnimals.map((t) => makeExportAnimal(t, pesosGuachera)),
    };
    downloadJSON(data, `deslechados-seleccionados-${new Date().toISOString().split("T")[0]}.json`);
  }, [serverTerneros, exportSeleccion, pesosGuachera]);

  const handleImport = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImportError(null);
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const json = JSON.parse(ev.target?.result as string);
          if (
            !json.version ||
            !json.animales ||
            !Array.isArray(json.animales) ||
            json.animales.length === 0
          ) {
            setImportError(
              "Formato inválido: el archivo debe contener 'version', 'fecha_exportacion' y 'animales' con al menos un animal."
            );
            setImportedData(null);
            return;
          }
          setImportedData(json);
          setImportError(null);
        } catch {
          setImportError(
            "Archivo JSON inválido. Verifique que el archivo tenga formato JSON correcto."
          );
          setImportedData(null);
        }
      };
      reader.readAsText(file);
    },
    []
  );

  const exitCalf = useCallback(
    async (id: string): Promise<boolean> => {
      setExitingId(id);
      setExitError(null);
      try {
        // No `at`: the backend uses its Clock (D-004).
        const calf = await exitCalfRequest(id, { performedBy: currentUser?.email ?? "" });
        const ternero = toTernero(calf);
        setServerTerneros((prev) =>
          prev.some((t) => t.id === ternero.id)
            ? prev.map((t) => (t.id === ternero.id ? { ...t, ...ternero } : t))
            : [ternero, ...prev]
        );
        setSelected((prev) => (prev && prev.id === ternero.id ? { ...prev, ...ternero } : prev));
        return true;
      } catch (err) {
        if (err instanceof ApiRequestError) {
          setExitError(err.message);
        } else {
          setExitError("No se pudo completar el egreso. Verificá la conexión e intentá de nuevo.");
        }
        return false;
      } finally {
        setExitingId(null);
      }
    },
    [currentUser, setServerTerneros, setSelected]
  );

  const clearExitError = useCallback(() => setExitError(null), []);

  return {
    // State
    confirmChange,
    setConfirmChange,
    expandedHistory,
    setExpandedHistory,
    jaulasCapacidad,
    setJaulasCapacidad,
    guacheraSearch,
    setGuacheraSearch,
    editIdentidad,
    setEditIdentidad,
    corralesCapacidad,
    setCorralesCapacidad,
    corralesTernerosPorGrupo,
    setCorralesTernerosPorGrupo,
    atrasados,
    setAtrasados,
    registrosLeche,
    setRegistrosLeche,
    exportSeleccion,
    setExportSeleccion,
    exportSexFilter,
    setExportSexFilter,
    importedData,
    setImportedData,
    importError,
    setImportError,
    showFaltantes,
    setShowFaltantes,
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
    stock,
    setStock,
    stockEditItem,
    setStockEditItem,
    showNuevoStock,
    setShowNuevoStock,
    editStockCompleto,
    setEditStockCompleto,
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

    // Derived data
    ingresados,
    egresados,
    guacheraHistorico,
    filteredIngresados,
    jaulasOcupadas,
    machosEnCorral,
    corralesOcupados,

    // Handlers
    exportarDeslechado,
    exportarTodosDeslechados,
    exportarSeleccionados,
    handleImport,
    exitCalf,
    clearExitError,
  };
}
