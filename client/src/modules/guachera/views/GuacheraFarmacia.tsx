import { useState } from "react";
import {
  ArrowLeft, Download, List, Search, AlertTriangle, Plus,
  Edit, Package, ClipboardList, Archive, CheckCircle, Clock,
} from "lucide-react";
import type {
  ProductoFarmacia, CategoriaFarmacia, UnidadMedida,
  MovimientoFarmacia,
} from "../../../types";
import { fmtDate, fmtShort } from "../../../utils/dates";

interface GuacheraFarmaciaProps {
  productos: ProductoFarmacia[];
  setProductos: React.Dispatch<React.SetStateAction<ProductoFarmacia[]>>;
  movimientosFarmacia: MovimientoFarmacia[];
  setMovimientosFarmacia: React.Dispatch<React.SetStateAction<MovimientoFarmacia[]>>;
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "stock" | "exportar" | "farmacia") => void;
  farmaciaView: "dashboard" | "lista" | "producto";
  setFarmaciaView: (v: "dashboard" | "lista" | "producto") => void;
  farmaciaSearch: string;
  setFarmaciaSearch: (v: string) => void;
  farmaciaCategoriaFiltro: CategoriaFarmacia | "todas";
  setFarmaciaCategoriaFiltro: (v: CategoriaFarmacia | "todas") => void;
  farmaciaEstadoFiltro: "todos" | "ok" | "bajo" | "critico" | "vencido";
  setFarmaciaEstadoFiltro: (v: "todos" | "ok" | "bajo" | "critico" | "vencido") => void;
  showNuevoProducto: boolean;
  setShowNuevoProducto: (v: boolean) => void;
  showMovimiento: { producto: ProductoFarmacia; tipo: "ENTRADA" | "SALIDA" | "AJUSTE" } | null;
  setShowMovimiento: (v: { producto: ProductoFarmacia; tipo: "ENTRADA" | "SALIDA" | "AJUSTE" } | null) => void;
  showFaltantesFarmacia: boolean;
  setShowFaltantesFarmacia: (v: boolean) => void;
  editarProducto: ProductoFarmacia | null;
  setEditarProducto: (p: ProductoFarmacia | null) => void;
  selectedProducto: ProductoFarmacia | null;
  setSelectedProducto: (p: ProductoFarmacia | null) => void;
}

/* ── Constants (module-level, stable references) ── */
const CATEGORIAS_FARMACIA: { key: CategoriaFarmacia; label: string; icon: string }[] = [
  { key: "Medicamentos", label: "Medicamentos", icon: "💊" },
  { key: "Insumos de aplicación", label: "Insumos de aplicación", icon: "💉" },
  { key: "Material de curación", label: "Material de curación", icon: "🩹" },
  { key: "Equipamiento", label: "Equipamiento", icon: "🔧" },
  { key: "Insumos de calostro", label: "Insumos de calostro", icon: "🍼" },
];

const UNIDADES_MEDIDA: { key: UnidadMedida; label: string }[] = [
  { key: "und", label: "Unidad" },
  { key: "ml", label: "Mililitro" },
  { key: "mg", label: "Miligramo" },
  { key: "gr", label: "Gramo" },
  { key: "dosis", label: "Dosis" },
  { key: "comp", label: "Comprimido" },
  { key: "amp", label: "Ampolla" },
  { key: "frasco", label: "Frasco" },
];

/* ── Helpers ── */
function getStockEstado(p: ProductoFarmacia): { label: string; cls: string; color: string } {
  if (p.stockActual === 0) return { label: "Agotado", cls: "text-red-700 bg-red-100 border-red-300", color: "red" };
  if (p.stockActual <= p.stockMinimo / 2) return { label: "Crítico", cls: "text-red-700 bg-red-100 border-red-300", color: "red" };
  if (p.stockActual <= p.stockMinimo) return { label: "Bajo", cls: "text-amber-700 bg-amber-50 border-amber-200", color: "amber" };
  return { label: "OK", cls: "text-emerald-700 bg-emerald-50 border-emerald-200", color: "emerald" };
}

function getEstadoVencimiento(p: ProductoFarmacia): { label: string; cls: string } | null {
  if (!p.fechaVencimiento) return null;
  const hoy = new Date();
  const vence = new Date(p.fechaVencimiento);
  const diasRestantes = Math.ceil((vence.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  if (diasRestantes < 0) return { label: "Vencido", cls: "text-red-700 bg-red-100 border-red-300" };
  if (diasRestantes <= 15) return { label: "Próximo a vencer", cls: "text-orange-700 bg-orange-50 border-orange-200" };
  return null;
}

export default function GuacheraFarmacia({
  productos,
  setProductos,
  movimientosFarmacia,
  setMovimientosFarmacia,
  setGuacheraView,
  farmaciaView,
  setFarmaciaView,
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
  selectedProducto,
  setSelectedProducto,
}: GuacheraFarmaciaProps) {
  const productosActivos = productos.filter(p => p.activo);

  /* ═══════════════════════════════════════════════
     Dashboard View
     ═══════════════════════════════════════════════ */
  if (farmaciaView === "dashboard") {
    const totalActivos = productosActivos.length;
    const stockBajo = productosActivos.filter(p => p.stockActual <= p.stockMinimo).length;
    const vencidos = productosActivos.filter(p => p.fechaVencimiento && new Date(p.fechaVencimiento) < new Date()).length;
    const ultimosMovs = [...movimientosFarmacia].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

    return (
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-serif text-xl text-foreground">Farmacia — Guachera</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{totalActivos} productos activos</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setFarmaciaView("lista"); }}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
            >
              <List size={14} /> Ir a Lista de Productos
            </button>
            <button
              onClick={() => setGuacheraView("panel")}
              className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all"
            >
              <ArrowLeft size={14} /> Volver al Panel
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5">
            <p className="text-sm font-medium text-blue-700 mb-2">Total Productos</p>
            <p className="font-serif text-4xl font-bold text-blue-900">{totalActivos}</p>
            <p className="font-mono text-xs mt-1 text-blue-600 uppercase tracking-wider">Activos en farmacia</p>
          </div>
          <div className={`border-2 rounded-xl p-5 ${stockBajo > 0 ? "bg-red-50 border-red-300" : "bg-emerald-50 border-emerald-300"}`}>
            <p className={`text-sm font-medium mb-2 ${stockBajo > 0 ? "text-red-700" : "text-emerald-700"}`}>Stock Bajo / Crítico</p>
            <p className={`font-serif text-4xl font-bold ${stockBajo > 0 ? "text-red-900" : "text-emerald-900"}`}>{stockBajo}</p>
            <p className={`font-mono text-xs mt-1 uppercase tracking-wider ${stockBajo > 0 ? "text-red-600" : "text-emerald-600"}`}>
              {stockBajo > 0 ? "Requieren reposición" : "Todo en nivel óptimo"}
            </p>
          </div>
          <div className={`border-2 rounded-xl p-5 ${vencidos > 0 ? "bg-red-50 border-red-300" : "bg-emerald-50 border-emerald-300"}`}>
            <p className={`text-sm font-medium mb-2 ${vencidos > 0 ? "text-red-700" : "text-emerald-700"}`}>Vencidos / Próximos a Vencer</p>
            <p className={`font-serif text-4xl font-bold ${vencidos > 0 ? "text-red-900" : "text-emerald-900"}`}>{vencidos}</p>
            <p className={`font-mono text-xs mt-1 uppercase tracking-wider ${vencidos > 0 ? "text-red-600" : "text-emerald-600"}`}>
              {vencidos > 0 ? "Requieren revisión" : "Sin vencimientos"}
            </p>
          </div>
        </div>

        {/* Alert banners */}
        {stockBajo > 0 && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle size={17} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-800">Hay {stockBajo} producto{stockBajo !== 1 ? "s" : ""} con stock bajo o crítico</p>
              <p className="text-xs text-amber-700 mt-0.5">Revise el listado de productos para gestionar las reposiciones necesarias.</p>
            </div>
          </div>
        )}
        {vencidos > 0 && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle size={17} className="text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-800">Hay {vencidos} producto{vencidos !== 1 ? "s" : ""} vencido{vencidos !== 1 ? "s" : ""}</p>
              <p className="text-xs text-red-700 mt-0.5">Los productos vencidos deben retirarse del stock activo.</p>
            </div>
          </div>
        )}

        {/* Últimos Movimientos */}
        <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-serif text-base text-foreground">Últimos Movimientos</h3>
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Últimas 5 operaciones</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted border-b border-border">
                  {["Fecha", "Producto", "Tipo", "Cantidad", "Destino"].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ultimosMovs.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-muted-foreground text-sm">Sin movimientos registrados.</td></tr>
                ) : (ultimosMovs.map(m => {
                  const prod = productos.find(p => p.id === m.productoId);
                  return (
                    <tr key={m.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">{fmtDate(m.createdAt)}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{prod?.nombre ?? m.productoId}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block font-mono text-xs font-bold tracking-widest px-2 py-0.5 rounded border ${
                          m.tipo === "ENTRADA" ? "text-emerald-700 bg-emerald-50 border-emerald-200" :
                          m.tipo === "SALIDA" ? "text-red-700 bg-red-50 border-red-200" : "text-amber-700 bg-amber-50 border-amber-200"
                        }`}>{m.tipo}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground">{m.cantidad} {m.unidadMedida}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{m.destino}</td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFaltantesFarmacia(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 active:scale-[0.99] transition-all"
          >
            <AlertTriangle size={14} /> Reporte de Faltantes
          </button>
          <button
            onClick={() => setShowNuevoProducto(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
          >
            <Plus size={14} /> Nuevo Producto
          </button>
        </div>

        {/* ── Modals ── */}
        {showNuevoProducto && (
          <NuevoProductoModal
            onClose={() => setShowNuevoProducto(false)}
            onCreated={(nuevo) => {
              setProductos(prev => [...prev, nuevo]);
              if (nuevo.stockActual > 0) {
                setMovimientosFarmacia(prev => [...prev, {
                  id: `mf${Date.now()}`,
                  productoId: nuevo.id,
                  tipo: "ENTRADA",
                  cantidad: nuevo.stockActual,
                  unidadMedida: nuevo.unidadMedida,
                  stockAnterior: 0,
                  stockNuevo: nuevo.stockActual,
                  destino: "Carga inicial",
                  observacion: "",
                  createdAt: new Date().toISOString(),
                }]);
              }
              setShowNuevoProducto(false);
            }}
          />
        )}
        {showFaltantesFarmacia && (
          <FaltantesFarmaciaModal
            productos={productosActivos}
            onClose={() => setShowFaltantesFarmacia(false)}
          />
        )}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════
     Lista de Productos View
     ═══════════════════════════════════════════════ */
  if (farmaciaView === "lista") {
    const prodFiltrados = productos.filter(p => {
      const matchSearch = !farmaciaSearch || p.nombre.toLowerCase().includes(farmaciaSearch.toLowerCase());
      const matchCat = farmaciaCategoriaFiltro === "todas" || p.categoria === farmaciaCategoriaFiltro;
      const estado = getStockEstado(p);
      const venc = getEstadoVencimiento(p);
      const matchEstado = farmaciaEstadoFiltro === "todos"
        || (farmaciaEstadoFiltro === "ok" && estado.color === "emerald")
        || (farmaciaEstadoFiltro === "bajo" && estado.color === "amber")
        || (farmaciaEstadoFiltro === "critico" && (estado.color === "red" || p.stockActual === 0))
        || (farmaciaEstadoFiltro === "vencido" && venc !== null);
      return matchSearch && matchCat && matchEstado;
    });

    const exportarLista = () => {
      const header = "Nombre,Categoría,Presentación,Stock Actual,Unidad,Stock Mínimo,Lote,Vencimiento,Proveedor,Estado";
      const rows = prodFiltrados.map(p => {
        const est = getStockEstado(p);
        return `"${p.nombre}","${p.categoria}","${p.presentacion}",${p.stockActual},${p.unidadMedida},${p.stockMinimo},"${p.lote}","${p.fechaVencimiento}","${p.proveedor}",${est.label}`;
      }).join("\n");
      const csv = `\uFEFF${header}\n${rows}`;
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `farmacia-productos-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    return (
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-serif text-xl text-foreground">Lista de Productos</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{productos.length} productos registrados</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportarLista} className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all">
              <Download size={14} /> Exportar Lista
            </button>
            <button onClick={() => setShowNuevoProducto(true)} className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all">
              <Plus size={14} /> Agregar Producto
            </button>
            <button onClick={() => setFarmaciaView("dashboard")} className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all">
              <ArrowLeft size={14} /> Volver
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={farmaciaSearch}
              onChange={e => setFarmaciaSearch(e.target.value)}
              placeholder="Buscar producto..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-card border border-border rounded-xl text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all"
            />
          </div>
          <select
            value={farmaciaCategoriaFiltro}
            onChange={e => setFarmaciaCategoriaFiltro(e.target.value as CategoriaFarmacia | "todas")}
            className="px-3 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
          >
            <option value="todas">Todas las categorías</option>
            {CATEGORIAS_FARMACIA.map(c => (
              <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
            ))}
          </select>
          <select
            value={farmaciaEstadoFiltro}
            onChange={e => setFarmaciaEstadoFiltro(e.target.value as "todos" | "ok" | "bajo" | "critico" | "vencido")}
            className="px-3 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
          >
            <option value="todos">Todos los estados</option>
            <option value="ok">OK</option>
            <option value="bajo">Bajo</option>
            <option value="critico">Crítico / Agotado</option>
            <option value="vencido">Vencido</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted border-b border-border">
                  {["Producto", "Categoría", "Stock", "Und", "Mínimo", "Vence", "Estado"].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {prodFiltrados.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground text-sm">No se encontraron productos con esos filtros.</td></tr>
                ) : (prodFiltrados.map(p => {
                  const est = getStockEstado(p);
                  const venc = getEstadoVencimiento(p);
                  return (
                    <tr key={p.id} className="hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => { setSelectedProducto(p); setFarmaciaView("producto"); }}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground text-sm">{p.nombre}</p>
                        <p className="font-mono text-xs text-muted-foreground">{p.presentacion}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{p.categoria}</td>
                      <td className="px-4 py-3 font-mono text-sm font-bold text-foreground">{p.stockActual}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{p.unidadMedida}</td>
                      <td className="px-4 py-3 font-mono text-sm text-muted-foreground">{p.stockMinimo}</td>
                      <td className="px-4 py-3">
                        {venc ? (
                          <span className={`inline-block font-mono text-xs font-semibold tracking-widest px-2 py-0.5 rounded border ${venc.cls}`}>
                            {venc.label}
                          </span>
                        ) : p.fechaVencimiento ? (
                          <span className="text-xs text-muted-foreground">{fmtShort(p.fechaVencimiento)}</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block font-mono text-xs font-semibold tracking-widest px-2 py-0.5 rounded border ${est.cls}`}>
                          {est.label}
                        </span>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modals */}
        {showNuevoProducto && (
          <NuevoProductoModal
            onClose={() => setShowNuevoProducto(false)}
            onCreated={(nuevo) => {
              setProductos(prev => [...prev, nuevo]);
              if (nuevo.stockActual > 0) {
                setMovimientosFarmacia(prev => [...prev, {
                  id: `mf${Date.now()}`,
                  productoId: nuevo.id,
                  tipo: "ENTRADA",
                  cantidad: nuevo.stockActual,
                  unidadMedida: nuevo.unidadMedida,
                  stockAnterior: 0,
                  stockNuevo: nuevo.stockActual,
                  destino: "Carga inicial",
                  observacion: "",
                  createdAt: new Date().toISOString(),
                }]);
              }
              setShowNuevoProducto(false);
            }}
          />
        )}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════
     Product Detail View
     ═══════════════════════════════════════════════ */
  if (farmaciaView === "producto" && selectedProducto) {
    const p = selectedProducto;
    const est = getStockEstado(p);
    const venc = getEstadoVencimiento(p);
    const movs = movimientosFarmacia.filter(m => m.productoId === p.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const archivarProducto = () => {
      setProductos(prev => prev.map(pr => pr.id === p.id ? { ...pr, activo: false } : pr));
      setFarmaciaView("lista");
      setSelectedProducto(null);
    };

    return (
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => { setFarmaciaView("lista"); setSelectedProducto(null); }} className="p-2 rounded-xl bg-card border border-border text-foreground hover:bg-muted transition-all">
              <ArrowLeft size={16} />
            </button>
            <div>
              <h2 className="font-serif text-xl text-foreground">{p.nombre}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">{p.categoria} · {p.presentacion}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setEditarProducto(p)} className="flex items-center gap-2 px-3 py-2 bg-card border border-border text-foreground rounded-xl text-sm font-medium hover:bg-muted transition-all">
              <Edit size={13} /> Editar
            </button>
            <button onClick={() => setShowMovimiento({ producto: p, tipo: "SALIDA" })} className="flex items-center gap-2 px-3 py-2 bg-orange-600 text-white rounded-xl text-sm font-medium hover:bg-orange-700 transition-all">
              <Package size={13} /> Salida
            </button>
            <button onClick={() => setShowMovimiento({ producto: p, tipo: "ENTRADA" })} className="flex items-center gap-2 px-3 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-all">
              <Package size={13} /> Entrada
            </button>
            <button onClick={() => setShowMovimiento({ producto: p, tipo: "AJUSTE" })} className="flex items-center gap-2 px-3 py-2 bg-amber-600 text-white rounded-xl text-sm font-medium hover:bg-amber-700 transition-all">
              <ClipboardList size={13} /> Ajustar
            </button>
            {p.activo && (
              <button onClick={archivarProducto} className="flex items-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-xl text-sm font-medium hover:bg-red-200 transition-all">
                <Archive size={13} /> Archivar
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* Datos Generales */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-5 py-3 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">Datos Generales</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Presentación</p><p className="text-sm font-medium text-foreground">{p.presentacion || "—"}</p></div>
                <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Concentración</p><p className="text-sm font-medium text-foreground">{p.concentracion || "—"}</p></div>
                <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Unidad de Medida</p><p className="text-sm font-medium text-foreground">{UNIDADES_MEDIDA.find(u => u.key === p.unidadMedida)?.label ?? p.unidadMedida}</p></div>
                <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Lote</p><p className="text-sm font-medium text-foreground">{p.lote || "—"}</p></div>
                <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Proveedor</p><p className="text-sm font-medium text-foreground">{p.proveedor || "—"}</p></div>
                <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Vencimiento</p><p className="text-sm font-medium text-foreground">{p.fechaVencimiento ? fmtShort(p.fechaVencimiento) : "—"}</p></div>
                <div className="col-span-2"><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Observaciones</p><p className="text-sm font-medium text-foreground">{p.observaciones || "—"}</p></div>
                <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Estado</p><p className="text-sm font-medium text-foreground">{p.activo ? "Activo" : "Archivado"}</p></div>
              </div>
            </div>
          </div>

          {/* Stock */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-5 py-3 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">Stock</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">Stock Actual</p>
                  <p className="font-serif text-3xl font-bold text-foreground">{p.stockActual} <span className="text-sm font-mono text-muted-foreground">{p.unidadMedida}</span></p>
                </div>
                <div className="flex-1">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">Stock Mínimo</p>
                  <p className="font-serif text-3xl font-bold text-muted-foreground">{p.stockMinimo} <span className="text-sm font-mono">{p.unidadMedida}</span></p>
                </div>
              </div>
              <div>
                <span className={`inline-block font-mono text-sm font-bold tracking-widest px-3 py-1 rounded border ${est.cls}`}>
                  {est.label}
                </span>
                {venc && (
                  <span className={`inline-block font-mono text-sm font-bold tracking-widest px-3 py-1 rounded border ml-2 ${venc.cls}`}>
                    {venc.label}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Movimientos */}
        <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-serif text-base text-foreground">Movimientos</h3>
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{movs.length} registros</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted border-b border-border">
                  {["Fecha", "Tipo", "Cantidad", "Stock Anterior", "Stock Nuevo", "Destino", "Observación"].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movs.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground text-sm">Sin movimientos registrados.</td></tr>
                ) : (movs.map(m => (
                  <tr key={m.id} className="hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">{fmtDate(m.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block font-mono text-xs font-bold tracking-widest px-2 py-0.5 rounded border ${
                        m.tipo === "ENTRADA" ? "text-emerald-700 bg-emerald-50 border-emerald-200" :
                        m.tipo === "SALIDA" ? "text-red-700 bg-red-50 border-red-200" : "text-amber-700 bg-amber-50 border-amber-200"
                      }`}>{m.tipo}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-bold text-foreground">{m.cantidad} {m.unidadMedida}</td>
                    <td className="px-4 py-3 font-mono text-sm text-muted-foreground">{m.stockAnterior}</td>
                    <td className="px-4 py-3 font-mono text-sm text-foreground">{m.stockNuevo}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{m.destino || "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px] truncate">{m.observacion || "—"}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modals */}
        {editarProducto && (
          <EditarProductoModal
            producto={editarProducto}
            onClose={() => setEditarProducto(null)}
            onSave={(form) => {
              setProductos(prev => prev.map(p => p.id === form.id ? form : p));
              setSelectedProducto(form);
              setEditarProducto(null);
            }}
          />
        )}
        {showMovimiento && (
          <MovimientoModal
            showMovimiento={showMovimiento}
            onClose={() => setShowMovimiento(null)}
            onConfirm={(stockAnt, stockNuevo, mov) => {
              setMovimientosFarmacia(prev => [...prev, mov]);
              setProductos(prev => prev.map(p =>
                p.id === showMovimiento.producto.id ? {
                  ...p,
                  stockActual: stockNuevo,
                  lote: mov.lote || p.lote,
                  fechaVencimiento: mov.fechaVencimiento || p.fechaVencimiento,
                  proveedor: mov.proveedor || p.proveedor,
                } : p
              ));
              setShowMovimiento(null);
            }}
          />
        )}
      </div>
    );
  }

  return null;
}

/* ═══════════════════════════════════════════════
   Sub-modals (extracted to avoid hooks-in-IIFE)
   ═══════════════════════════════════════════════ */

function NuevoProductoModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (nuevo: ProductoFarmacia) => void;
}) {
  const [form, setForm] = useState<Partial<ProductoFarmacia>>({
    nombre: "", categoria: "Medicamentos", presentacion: "", concentracion: "",
    unidadMedida: "und", stockActual: 0, stockMinimo: 0, lote: "",
    fechaVencimiento: "", proveedor: "", observaciones: "", activo: true,
  });
  const setF = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-lg mx-4 border border-border p-6 max-h-[85vh] overflow-y-auto">
        <h3 className="font-serif font-bold text-lg text-foreground mb-4">Nuevo Producto</h3>
        <div className="space-y-4 mb-6">
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Nombre *</label>
            <input value={form.nombre || ""} onChange={e => setF("nombre", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Categoría *</label>
            <select value={form.categoria} onChange={e => setF("categoria", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60">
              {CATEGORIAS_FARMACIA.map(c => (<option key={c.key} value={c.key}>{c.label}</option>))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Presentación</label>
              <input value={form.presentacion || ""} onChange={e => setF("presentacion", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Concentración</label>
              <input value={form.concentracion || ""} onChange={e => setF("concentracion", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Unidad de Medida *</label>
              <select value={form.unidadMedida} onChange={e => setF("unidadMedida", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60">
                {UNIDADES_MEDIDA.map(u => (<option key={u.key} value={u.key}>{u.label}</option>))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Lote</label>
              <input value={form.lote || ""} onChange={e => setF("lote", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Stock Actual</label>
              <input type="number" min={0} step={0.01} value={form.stockActual || 0} onChange={e => setF("stockActual", parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Stock Mínimo</label>
              <input type="number" min={0} step={0.01} value={form.stockMinimo || 0} onChange={e => setF("stockMinimo", parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Fecha de Vencimiento</label>
              <input type="date" value={form.fechaVencimiento || ""} onChange={e => setF("fechaVencimiento", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Proveedor</label>
              <input value={form.proveedor || ""} onChange={e => setF("proveedor", e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Observaciones</label>
            <textarea value={form.observaciones || ""} onChange={e => setF("observaciones", e.target.value)} rows={3} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted transition-all">Cancelar</button>
            <button onClick={() => {
              if (!form.nombre) return;
              const nuevo: ProductoFarmacia = {
                id: `pf${Date.now()}`,
                nombre: form.nombre || "",
                categoria: form.categoria as CategoriaFarmacia || "Medicamentos",
                presentacion: form.presentacion || "",
                concentracion: form.concentracion || "",
                unidadMedida: form.unidadMedida as UnidadMedida || "und",
                stockActual: form.stockActual || 0,
                stockMinimo: form.stockMinimo || 0,
                lote: form.lote || "",
                fechaVencimiento: form.fechaVencimiento || "",
                proveedor: form.proveedor || "",
                observaciones: form.observaciones || "",
                activo: true,
              };
              onCreated(nuevo);
            }} className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all">
              Guardar Producto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MovimientoModal({
  showMovimiento,
  onClose,
  onConfirm,
}: {
  showMovimiento: { producto: ProductoFarmacia; tipo: "ENTRADA" | "SALIDA" | "AJUSTE" };
  onClose: () => void;
  onConfirm: (stockAnt: number, stockNuevo: number, mov: MovimientoFarmacia & { lote?: string; fechaVencimiento?: string; proveedor?: string }) => void;
}) {
  const { producto, tipo } = showMovimiento;
  const [cantidad, setCantidad] = useState(0);
  const [destino, setDestino] = useState("");
  const [observacion, setObservacion] = useState("");
  const [motivo, setMotivo] = useState("");
  const [proveedorMov, setProveedorMov] = useState("");
  const [loteMov, setLoteMov] = useState("");
  const [fechaVencMov, setFechaVencMov] = useState("");

  const previewStock = tipo === "ENTRADA" ? producto.stockActual + cantidad
    : tipo === "SALIDA" ? Math.max(0, producto.stockActual - cantidad)
    : Math.max(0, producto.stockActual + cantidad);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-md mx-4 border border-border p-6">
        <h3 className="font-serif font-bold text-lg text-foreground mb-1">
          {tipo === "ENTRADA" ? "Registrar Entrada" : tipo === "SALIDA" ? "Registrar Salida" : "Ajustar Stock"}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">{producto.nombre} · Stock actual: <span className="font-mono font-bold text-foreground">{producto.stockActual} {producto.unidadMedida}</span></p>
        <div className="space-y-4 mb-6">
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
              Cantidad ({producto.unidadMedida}) *
            </label>
            <input type="number" min={0} step={0.01} value={cantidad || ""} onChange={e => setCantidad(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
          </div>

          {tipo === "ENTRADA" && (
            <>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Proveedor</label>
                <input value={proveedorMov} onChange={e => setProveedorMov(e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Lote</label>
                  <input value={loteMov} onChange={e => setLoteMov(e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Vencimiento</label>
                  <input type="date" value={fechaVencMov} onChange={e => setFechaVencMov(e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
                </div>
              </div>
            </>
          )}

          {tipo === "SALIDA" && (
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Destino / Aplicado a *</label>
              <input value={destino} onChange={e => setDestino(e.target.value)} placeholder="Ej: Ternero #0421" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
          )}

          {tipo === "AJUSTE" && (
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Motivo del Ajuste *</label>
              <input value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ej: Diferencia de inventario" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
            </div>
          )}

          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Observación</label>
            <textarea value={observacion} onChange={e => setObservacion(e.target.value)} rows={2} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 resize-none" />
          </div>

          {/* Preview */}
          <div className="bg-muted rounded-xl p-4 space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Vista previa del stock</p>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Stock actual</span>
              <span className="font-mono font-bold text-foreground">{producto.stockActual} {producto.unidadMedida}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Stock después</span>
              <span className={`font-mono font-bold ${previewStock < producto.stockMinimo ? "text-red-600" : "text-foreground"}`}>
                {previewStock} {producto.unidadMedida}
              </span>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted transition-all">Cancelar</button>
            <button onClick={() => {
              if (cantidad <= 0) return;
              if (tipo === "SALIDA" && !destino) return;
              if (tipo === "AJUSTE" && !motivo) return;
              const stockAnt = producto.stockActual;
              const stockNuevo = previewStock;
              onConfirm(stockAnt, stockNuevo, {
                id: `mf${Date.now()}`,
                productoId: producto.id,
                tipo,
                cantidad,
                unidadMedida: producto.unidadMedida,
                stockAnterior: stockAnt,
                stockNuevo,
                destino: tipo === "SALIDA" ? destino : (tipo === "ENTRADA" ? (proveedorMov || "Entrada manual") : motivo),
                observacion,
                createdAt: new Date().toISOString(),
                lote: loteMov,
                fechaVencimiento: fechaVencMov,
                proveedor: proveedorMov,
              });
            }} className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all">
              Confirmar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditarProductoModal({
  producto,
  onClose,
  onSave,
}: {
  producto: ProductoFarmacia;
  onClose: () => void;
  onSave: (form: ProductoFarmacia) => void;
}) {
  const [form, setForm] = useState<ProductoFarmacia>({ ...producto });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-lg mx-4 border border-border p-6 max-h-[85vh] overflow-y-auto">
        <h3 className="font-serif font-bold text-lg text-foreground mb-4">Editar Producto</h3>
        <div className="space-y-4 mb-6">
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Nombre *</label>
            <input value={form.nombre} onChange={e => setForm(prev => ({ ...prev, nombre: e.target.value }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Categoría *</label>
            <select value={form.categoria} onChange={e => setForm(prev => ({ ...prev, categoria: e.target.value as CategoriaFarmacia }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60">
              {CATEGORIAS_FARMACIA.map(c => (<option key={c.key} value={c.key}>{c.label}</option>))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Presentación</label>
            <input value={form.presentacion} onChange={e => setForm(prev => ({ ...prev, presentacion: e.target.value }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" /></div>
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Concentración</label>
            <input value={form.concentracion} onChange={e => setForm(prev => ({ ...prev, concentracion: e.target.value }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Unidad de Medida *</label>
            <select value={form.unidadMedida} onChange={e => setForm(prev => ({ ...prev, unidadMedida: e.target.value as UnidadMedida }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60">
              {UNIDADES_MEDIDA.map(u => (<option key={u.key} value={u.key}>{u.label}</option>))}
            </select></div>
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Lote</label>
            <input value={form.lote} onChange={e => setForm(prev => ({ ...prev, lote: e.target.value }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Stock Actual</label>
            <input type="number" min={0} step={0.01} value={form.stockActual} onChange={e => setForm(prev => ({ ...prev, stockActual: parseFloat(e.target.value) || 0 }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" /></div>
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Stock Mínimo</label>
            <input type="number" min={0} step={0.01} value={form.stockMinimo} onChange={e => setForm(prev => ({ ...prev, stockMinimo: parseFloat(e.target.value) || 0 }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Fecha de Vencimiento</label>
            <input type="date" value={form.fechaVencimiento} onChange={e => setForm(prev => ({ ...prev, fechaVencimiento: e.target.value }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" /></div>
            <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Proveedor</label>
            <input value={form.proveedor} onChange={e => setForm(prev => ({ ...prev, proveedor: e.target.value }))} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60" /></div>
          </div>
          <div><label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Observaciones</label>
          <textarea value={form.observaciones} onChange={e => setForm(prev => ({ ...prev, observaciones: e.target.value }))} rows={3} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 resize-none" /></div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted transition-all">Cancelar</button>
            <button onClick={() => onSave(form)} className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all">Guardar Cambios</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FaltantesFarmaciaModal({
  productos,
  onClose,
}: {
  productos: ProductoFarmacia[];
  onClose: () => void;
}) {
  const faltantes = productos.filter(p => p.stockActual <= p.stockMinimo);

  const downloadReport = () => {
    const header = "Categoría,Producto,Stock Actual,Unidad,Stock Mínimo,Estado,Proveedor";
    const rows = faltantes.map(p => {
      const est = getStockEstado(p);
      return `"${p.categoria}","${p.nombre}",${p.stockActual},${p.unidadMedida},${p.stockMinimo},${est.label},"${p.proveedor}"`;
    }).join("\n");
    const csv = `\uFEFF${header}\n${rows}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `farmacia-faltantes-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-2xl mx-4 border border-border p-6 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <h3 className="font-serif font-bold text-lg text-foreground">Reporte de Faltantes — Farmacia</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-muted transition-all">✕</button>
        </div>
        {faltantes.length === 0 ? (
          <div className="p-8 text-center"><CheckCircle size={36} className="mx-auto text-emerald-500 mb-3" /><p className="text-foreground font-semibold">No hay productos faltantes</p><p className="text-sm text-muted-foreground mt-1">Todos los productos están por encima de su nivel mínimo.</p></div>
        ) : (
          <>
            <div className="overflow-y-auto flex-1 min-h-0">
              <table className="w-full text-sm">
                <thead><tr className="bg-muted border-b border-border">{["Categoría", "Producto", "Stock Actual", "Unidad", "Stock Mínimo", "Estado", "Proveedor"].map(h => (<th key={h} className="text-left px-3 py-2.5 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>))}</tr></thead>
                <tbody className="divide-y divide-border">
                  {faltantes.map(p => {
                    const est = getStockEstado(p);
                    return (<tr key={p.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">{p.categoria}</td>
                      <td className="px-3 py-2.5 font-medium text-foreground">{p.nombre}</td>
                      <td className="px-3 py-2.5 font-mono text-sm text-foreground">{p.stockActual}</td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">{p.unidadMedida}</td>
                      <td className="px-3 py-2.5 font-mono text-sm text-muted-foreground">{p.stockMinimo}</td>
                      <td className="px-3 py-2.5"><span className={`inline-block font-mono text-xs font-semibold tracking-widest px-2 py-0.5 rounded border ${est.cls}`}>{est.label}</span></td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">{p.proveedor || "—"}</td>
                    </tr>);
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pt-4 border-t border-border flex-shrink-0">
              <button onClick={downloadReport} className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"><Download size={14} /> Descargar Reporte (.csv)</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
