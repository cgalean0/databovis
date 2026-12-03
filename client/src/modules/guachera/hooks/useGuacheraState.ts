import { useState, useMemo, useCallback } from "react";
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

    // Derived data
    ingresados,
    filteredIngresados,
    jaulasOcupadas,
    machosEnCorral,
    corralesOcupados,

    // Handlers
    exportarDeslechado,
    exportarTodosDeslechados,
    exportarSeleccionados,
    handleImport,
  };
}
