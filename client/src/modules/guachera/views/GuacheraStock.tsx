import { useState } from "react";
import {
  ArrowLeft, Plus, AlertTriangle, CheckCircle, Download,
} from "lucide-react";
import type { StockItem } from "../../../types";
import { CATEGORIAS } from "../../../data/seed";

interface GuacheraStockProps {
  stock: StockItem[];
  setStock: React.Dispatch<React.SetStateAction<StockItem[]>>;
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "stock" | "exportar" | "farmacia") => void;
  showNuevoStock: boolean;
  setShowNuevoStock: (v: boolean) => void;
  showFaltantes: boolean;
  setShowFaltantes: (v: boolean) => void;
  stockEditItem: StockItem | null;
  setStockEditItem: (s: StockItem | null) => void;
  deleteStockConfirm: string | null;
  setDeleteStockConfirm: (id: string | null) => void;
}

/* ── Helpers ── */
function getStockLevel(s: StockItem): { bg: string; badge: string | null } {
  if (s.cantidad === 0) return { bg: "bg-red-100", badge: "AGOTADO" };
  if (s.cantidad <= s.nivelMinimo / 2) return { bg: "bg-red-50", badge: null };
  if (s.cantidad <= s.nivelMinimo) return { bg: "bg-red-50", badge: null };
  if (s.cantidad <= s.nivelMinimo * 2) return { bg: "bg-amber-50", badge: null };
  return { bg: "bg-emerald-50", badge: null };
}

function stockBarClass(s: StockItem): string {
  if (s.cantidad === 0) return "bg-red-600";
  if (s.cantidad <= s.nivelMinimo / 2) return "bg-red-500";
  if (s.cantidad <= s.nivelMinimo) return "bg-red-400";
  if (s.cantidad <= s.nivelMinimo * 2) return "bg-amber-400";
  return "bg-emerald-400";
}

function stockBarWidth(s: StockItem): number {
  if (s.nivelMinimo === 0) return 100;
  const ratio = s.cantidad / (s.nivelMinimo * 2);
  return Math.min(100, Math.round(ratio * 100));
}

function getEstadoFaltante(s: StockItem): string {
  if (s.cantidad === 0) return "Agotado";
  if (s.cantidad <= s.nivelMinimo / 2) return "Crítico";
  return "Bajo";
}

function getEstadoCls(s: StockItem): string {
  if (s.cantidad === 0) return "text-red-700 bg-red-100 border-red-300";
  if (s.cantidad <= s.nivelMinimo / 2) return "text-red-700 bg-red-50 border-red-200";
  return "text-amber-700 bg-amber-50 border-amber-200";
}

function downloadFaltantesReport(faltantes: StockItem[]) {
  const header = "Categoría,Elemento,Cantidad Disponible,Unidad,Cantidad Mínima,Estado";
  const rows = faltantes.map(s =>
    `${s.categoria},"${s.nombre}",${s.cantidad},${s.unidad},${s.nivelMinimo},${getEstadoFaltante(s)}`
  ).join("\n");
  const csv = `\uFEFF${header}\n${rows}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reporte-faltantes-guachera-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function GuacheraStock({
  stock,
  setStock,
  setGuacheraView,
  showNuevoStock,
  setShowNuevoStock,
  showFaltantes,
  setShowFaltantes,
  stockEditItem,
  setStockEditItem,
  deleteStockConfirm,
  setDeleteStockConfirm,
}: GuacheraStockProps) {
  const faltantes = stock.filter(s => s.cantidad <= s.nivelMinimo);

  const adjustStock = (id: string, delta: number) => {
    setStock(prev => prev.map(s =>
      s.id === id ? { ...s, cantidad: Math.max(0, s.cantidad + delta) } : s
    ));
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-serif text-xl text-foreground">Stock — Guachera</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{stock.length} elementos registrados</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNuevoStock(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
          >
            <Plus size={14} /> Agregar Item
          </button>
          <button
            onClick={() => setShowFaltantes(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 active:scale-[0.99] transition-all"
          >
            <AlertTriangle size={14} /> Reporte de Faltantes {faltantes.length > 0 && `(${faltantes.length})`}
          </button>
          <button
            onClick={() => setGuacheraView("panel")}
            className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all"
          >
            <ArrowLeft size={14} /> Volver al Panel
          </button>
        </div>
      </div>

      {/* ── Stock Edit Modal ── */}
      {stockEditItem && (
        <StockEditModal
          item={stockEditItem}
          onClose={() => setStockEditItem(null)}
          onSave={(updated) => {
            setStock(prev => prev.map(s => s.id === updated.id ? updated : s));
            setStockEditItem(null);
          }}
        />
      )}

      {/* ── Nuevo Item Modal ── */}
      {showNuevoStock && (
        <NuevoStockModal
          onClose={() => setShowNuevoStock(false)}
          onCreated={(newItem) => {
            setStock(prev => [...prev, newItem]);
            setShowNuevoStock(false);
          }}
        />
      )}

      {/* ── Reporte de Faltantes Modal ── */}
      {showFaltantes && (
        <FaltantesStockModal
          faltantes={faltantes}
          onClose={() => setShowFaltantes(false)}
          onDownload={() => downloadFaltantesReport(faltantes)}
        />
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteStockConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteStockConfirm(null)} />
          <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-sm mx-4 border border-border p-6">
            <h3 className="font-serif font-bold text-lg text-foreground mb-2">¿Eliminar item?</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {stock.find(s => s.id === deleteStockConfirm)?.nombre} se eliminará del stock permanentemente.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteStockConfirm(null)}
                className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted"
              >
                Cancelar
              </button>
              <button
                onClick={() => { setStock(prev => prev.filter(s => s.id !== deleteStockConfirm)); setDeleteStockConfirm(null); }}
                className="flex-1 py-3 bg-red-600 text-white rounded-xl font-semibold text-sm hover:bg-red-700"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Category Sections ── */}
      {CATEGORIAS.map(cat => {
        const items = stock.filter(s => s.categoria === cat.key);
        if (items.length === 0) return null;
        return (
          <div key={cat.key} className="mb-6">
            <h3 className="font-mono text-sm uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
              <span>{cat.icon}</span> {cat.label}
            </h3>
            <div className="space-y-2">
              {items.map(s => {
                const level = getStockLevel(s);
                return (
                  <div
                    key={s.id}
                    className={`${level.bg} border border-border rounded-xl p-4 hover:shadow-sm transition-shadow cursor-pointer`}
                    onClick={() => setStockEditItem(s)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="font-medium text-foreground text-sm truncate">{s.nombre}</p>
                        {level.badge && (
                          <span className="font-mono text-[11px] font-bold tracking-widest text-red-700 bg-red-200 px-1.5 py-0.5 rounded uppercase">
                            {level.badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                        <button
                          onClick={e => { e.stopPropagation(); adjustStock(s.id, -1); }}
                          className="w-7 h-7 flex items-center justify-center bg-card border border-border rounded-lg text-foreground font-bold hover:bg-muted transition-all text-sm"
                          disabled={s.cantidad <= 0}
                        >
                          −
                        </button>
                        <span className="font-mono text-lg font-bold text-foreground min-w-[4rem] text-center tabular-nums">
                          {s.cantidad}
                        </span>
                        <button
                          onClick={e => { e.stopPropagation(); adjustStock(s.id, 1); }}
                          className="w-7 h-7 flex items-center justify-center bg-card border border-border rounded-lg text-foreground font-bold hover:bg-muted transition-all text-sm"
                        >
                          +
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); setDeleteStockConfirm(s.id); }}
                          className="w-7 h-7 flex items-center justify-center bg-card border border-border rounded-lg text-muted-foreground hover:text-red-600 hover:border-red-300 transition-all"
                          title="Eliminar item"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6" /></svg>
                        </button>
                      </div>
                    </div>

                    {/* Unit label */}
                    <p className="font-mono text-xs text-muted-foreground mb-2">{s.unidad} · Mínimo: {s.nivelMinimo}</p>

                    {/* Progress bar */}
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${stockBarClass(s)}`}
                        style={{ width: `${stockBarWidth(s)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Sub-modals (extracted to valid hooks callsites)
   ═══════════════════════════════════════════════ */

function StockEditModal({
  item,
  onClose,
  onSave,
}: {
  item: StockItem;
  onClose: () => void;
  onSave: (updated: StockItem) => void;
}) {
  const [editNombre, setEditNombre] = useState(item.nombre);
  const [editCategoria, setEditCategoria] = useState(item.categoria);
  const [editCantidad, setEditCantidad] = useState(item.cantidad);
  const [editUnidad, setEditUnidad] = useState(item.unidad);
  const [editMinimo, setEditMinimo] = useState(item.nivelMinimo);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-sm mx-4 border border-border p-6">
        <h3 className="font-serif font-bold text-lg text-foreground mb-4">Editar Item</h3>
        <div className="space-y-4 mb-6">
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Nombre</label>
            <input
              value={editNombre}
              onChange={e => setEditNombre(e.target.value)}
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Categoría</label>
            <select
              value={editCategoria}
              onChange={e => setEditCategoria(e.target.value as StockItem["categoria"])}
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            >
              <option value="Alimentación">Alimentación</option>
              <option value="Bienestar">Bienestar</option>
              <option value="Sanitización">Sanitización</option>
            </select>
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Cantidad</label>
            <input
              type="number"
              min={0}
              value={editCantidad}
              onChange={e => setEditCantidad(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Unidad</label>
            <select
              value={editUnidad}
              onChange={e => setEditUnidad(e.target.value as StockItem["unidad"])}
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            >
              <option value="unidades">unidades</option>
              <option value="kg">kg</option>
              <option value="litros">litros</option>
            </select>
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Nivel Mínimo</label>
            <input
              type="number"
              min={0}
              value={editMinimo}
              onChange={e => setEditMinimo(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={() => onSave({ ...item, nombre: editNombre, categoria: editCategoria, cantidad: editCantidad, unidad: editUnidad, nivelMinimo: editMinimo })}
            className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

function NuevoStockModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (item: StockItem) => void;
}) {
  const [newNombre, setNewNombre] = useState("");
  const [newCategoria, setNewCategoria] = useState<StockItem["categoria"]>("Alimentación");
  const [newCantidad, setNewCantidad] = useState(0);
  const [newUnidad, setNewUnidad] = useState<StockItem["unidad"]>("unidades");
  const [newMinimo, setNewMinimo] = useState(0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-sm mx-4 border border-border p-6">
        <h3 className="font-serif font-bold text-lg text-foreground mb-4">Nuevo Item</h3>
        <div className="space-y-4 mb-6">
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Nombre</label>
            <input
              value={newNombre}
              onChange={e => setNewNombre(e.target.value)}
              placeholder="Nombre del elemento"
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Categoría</label>
            <select
              value={newCategoria}
              onChange={e => setNewCategoria(e.target.value as StockItem["categoria"])}
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            >
              <option value="Alimentación">Alimentación</option>
              <option value="Bienestar">Bienestar</option>
              <option value="Sanitización">Sanitización</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Cantidad</label>
              <input
                type="number"
                min={0}
                value={newCantidad}
                onChange={e => setNewCantidad(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
              />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Unidad</label>
              <select
                value={newUnidad}
                onChange={e => setNewUnidad(e.target.value as StockItem["unidad"])}
                className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
              >
                <option value="unidades">unidades</option>
                <option value="kg">kg</option>
                <option value="litros">litros</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Nivel Mínimo</label>
            <input
              type="number"
              min={0}
              value={newMinimo}
              onChange={e => setNewMinimo(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              if (!newNombre.trim()) return;
              onCreated({
                id: `s${Date.now()}`,
                nombre: newNombre.trim(),
                categoria: newCategoria,
                cantidad: newCantidad,
                unidad: newUnidad,
                nivelMinimo: newMinimo,
              });
            }}
            className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all"
          >
            Agregar
          </button>
        </div>
      </div>
    </div>
  );
}

function FaltantesStockModal({
  faltantes,
  onClose,
  onDownload,
}: {
  faltantes: StockItem[];
  onClose: () => void;
  onDownload: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-2xl mx-4 border border-border p-6 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <h3 className="font-serif font-bold text-lg text-foreground">Reporte de Faltantes</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-muted transition-all"
          >
            ✕
          </button>
        </div>
        {faltantes.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle size={36} className="mx-auto text-emerald-500 mb-3" />
            <p className="text-foreground font-semibold">No hay elementos faltantes</p>
            <p className="text-sm text-muted-foreground mt-1">Todos los elementos están por encima de su nivel mínimo.</p>
          </div>
        ) : (
          <>
            <div className="overflow-y-auto flex-1 min-h-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {["Categoría", "Elemento", "Cant. Disponible", "Cant. Mínima", "Estado"].map(h => (
                      <th key={h} className="text-left px-3 py-2.5 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {faltantes.map(s => (
                    <tr key={s.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">{s.categoria}</td>
                      <td className="px-3 py-2.5 font-medium text-foreground">{s.nombre}</td>
                      <td className="px-3 py-2.5 font-mono text-sm">{s.cantidad} {s.unidad}</td>
                      <td className="px-3 py-2.5 font-mono text-sm">{s.nivelMinimo} {s.unidad}</td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-block font-mono text-xs font-semibold tracking-widest px-2 py-0.5 rounded border ${getEstadoCls(s)}`}>
                          {getEstadoFaltante(s)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pt-4 border-t border-border flex-shrink-0">
              <button
                onClick={onDownload}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
              >
                <Download size={14} /> Descargar Reporte (.csv)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
