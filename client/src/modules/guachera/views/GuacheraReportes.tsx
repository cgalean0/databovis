import {
  ArrowLeft, Download, FileText, AlertTriangle, Clock,
} from "lucide-react";
import type { Ternero } from "../../../types";
import { isDeslechado } from "../../../utils/stages";
import { fmtShort, diasEnGuachera } from "../../../utils/dates";
import { StageBadge } from "../../../components/ui/display";
import { downloadImportTxt } from "../../../utils/export";

interface ImportedAnimal {
  id_interno: string;
  senasa_caravana?: string;
  sexo: string;
  fecha_nacimiento: string;
  fecha_ingreso_guachera?: string;
  etapa_egreso?: string;
  fecha_egreso?: string;
  peso_inicial: number | null;
  peso_final: number | null;
  ganancia_promedio_diaria: number | null;
  historial_etapas?: { fecha: string; desde: string; hasta: string; usuario: string }[];
}

interface ImportedData {
  version: string;
  area_origen: string;
  fecha_exportacion: string;
  animales: ImportedAnimal[];
}

interface GuacheraReportesProps {
  ingresados: Ternero[];
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "stock" | "exportar" | "farmacia") => void;
  exportSexFilter: "todos" | "M" | "H";
  setExportSexFilter: (v: "todos" | "M" | "H") => void;
  exportSeleccion: Set<number>;
  setExportSeleccion: React.Dispatch<React.SetStateAction<Set<number>>>;
  exportedDeslechados: Set<number>;
  exportarDeslechado: (t: Ternero) => void;
  exportarSeleccionados: () => void;
  handleImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  importedData: ImportedData | null;
  setImportedData: (d: ImportedData | null) => void;
  importError: string | null;
  setImportError: (e: string | null) => void;
}

export default function GuacheraReportes({
  ingresados,
  setGuacheraView,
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
}: GuacheraReportesProps) {
  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-serif text-xl text-foreground">Exportar / Importar — Guachera</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Exportar deslechados como JSON o importar historiales</p>
        </div>
        <button
          onClick={() => setGuacheraView("panel")}
          className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all"
        >
          <ArrowLeft size={14} /> Volver al Panel
        </button>
      </div>

      {/* ═══ A. Exportar Deslechados ═══ */}
      {(() => {
        const deslechadosBase = ingresados.filter(t => t.etapaActual && isDeslechado(t.etapaActual));
        const filtered = deslechadosBase.filter(t => exportSexFilter === "todos" || t.sexo === exportSexFilter);
        const allSelected = filtered.length > 0 && filtered.every(t => exportSeleccion.has(t.id));
        return (
          <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-base text-foreground">Exportar Deslechados</h3>
                  <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                    Los animales en etapa DESLECHADA / DESLECHADO pueden exportarse como JSON estructurado
                  </p>
                </div>
                <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  {deslechadosBase.length} deslechado{deslechadosBase.length !== 1 ? "s" : ""}
                </span>
              </div>
              {/* Sex filter buttons */}
              <div className="flex items-center gap-2 mt-2">
                {([{ label: "Todos", val: "todos" }, { label: "Machos", val: "M" }, { label: "Hembras", val: "H" }] as const).map(({ label, val }) => (
                  <button
                    key={val}
                    onClick={() => setExportSexFilter(val)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      exportSexFilter === val ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="px-5 py-12 text-center text-muted-foreground text-sm">
                <Download size={28} className="mx-auto text-muted-foreground/50 mb-3" />
                <p>No hay animales en etapa DESLECHADA o DESLECHADO{exportSexFilter !== "todos" ? " con ese sexo" : ""}.</p>
                <p className="font-mono text-xs mt-1">Los animales en etapa final de guachera aparecerán aquí para su exportación.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted border-b border-border">
                        <th className="px-4 py-3 w-10">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={() => {
                              if (allSelected) {
                                setExportSeleccion(prev => {
                                  const next = new Set(prev);
                                  filtered.forEach(t => next.delete(t.id));
                                  return next;
                                });
                              } else {
                                setExportSeleccion(prev => {
                                  const next = new Set(prev);
                                  filtered.forEach(t => next.add(t.id));
                                  return next;
                                });
                              }
                            }}
                            className="rounded border-border"
                          />
                        </th>
                        {["Identificación", "Sexo", "Ingreso a Guachera", "Días", "Etapa", "Exportar"].map(h => (
                          <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filtered.map(t => (
                        <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={exportSeleccion.has(t.id)}
                              onChange={() => {
                                setExportSeleccion(prev => {
                                  const next = new Set(prev);
                                  if (next.has(t.id)) next.delete(t.id); else next.add(t.id);
                                  return next;
                                });
                              }}
                              className="rounded border-border"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-foreground text-sm">{t.caravana || t.id}</p>
                            {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">{t.botonIdentificatorio}</p>}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? fmtShort(t.fechaIngresoGuachera) : "—"}</td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? `${diasEnGuachera(t.fechaIngresoGuachera)}d` : "—"}</td>
                          <td className="px-4 py-3"><StageBadge etapa={t.etapaActual!} /></td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => exportarDeslechado(t)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200 transition-all whitespace-nowrap"
                            >
                              <Download size={11} /> Exportar JSON
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-5 py-4 border-t border-border flex items-center justify-between">
                  <p className="font-mono text-xs text-muted-foreground">
                    El JSON incluye datos del animal, etapas y pesos registrados
                  </p>
                  <button
                    onClick={exportarSeleccionados}
                    disabled={exportSeleccion.size === 0}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download size={14} /> Exportar Seleccionados ({exportSeleccion.size})
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })()}

      {/* ═══ B. Importar Historial ═══ */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="font-serif text-base text-foreground">Importar Historial</h3>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
            Seleccione un archivo JSON exportado previamente para visualizar su contenido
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
            <p className="font-mono text-xs text-muted-foreground mt-3">Solo archivos .json con formato de exportación de CowControl</p>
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
                <div className="mb-3 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="font-mono">Versión: {importedData.version}</span>
                  <span className="font-mono">Origen: {importedData.area_origen}</span>
                  <span className="font-mono">Exportado: {importedData.fecha_exportacion ? new Date(importedData.fecha_exportacion).toLocaleString("es-AR") : "—"}</span>
                </div>
                <div className="overflow-x-auto border border-border rounded-xl">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted border-b border-border">
                        {["ID Interno", "Caravana", "Sexo", "Nacimiento", "Ingreso", "Etapa Egreso", "Fecha Egreso", "Peso Inicial", "Peso Final", "GDP"].map(h => (
                          <th key={h} className="text-left px-3 py-2.5 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {importedData.animales.map((a: any, i: number) => (
                        <tr key={i} className="hover:bg-muted/50 transition-colors">
                          <td className="px-3 py-2.5 font-semibold text-foreground text-xs">{a.id_interno}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.senasa_caravana || "—"}</td>
                          <td className="px-3 py-2.5 text-xs text-muted-foreground">{a.sexo}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_nacimiento}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_ingreso_guachera || "—"}</td>
                          <td className="px-3 py-2.5 text-xs">{a.etapa_egreso}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_egreso}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.peso_inicial !== null ? `${a.peso_inicial} kg` : "—"}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.peso_final !== null ? `${a.peso_final} kg` : "—"}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.ganancia_promedio_diaria !== null ? `${a.ganancia_promedio_diaria.toFixed(3)} kg/d` : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Stage history accordion for imported data */}
                {importedData.animales.some((a: any) => a.historial_etapas?.length > 0) && (
                  <div className="mt-4">
                    <details className="bg-card border border-border rounded-xl overflow-hidden">
                      <summary className="px-4 py-3 cursor-pointer hover:bg-muted transition-colors flex items-center gap-2 text-sm font-medium text-foreground">
                        <Clock size={14} /> Ver historial de etapas
                      </summary>
                      <div className="px-4 py-3 space-y-3 border-t border-border">
                        {importedData.animales.map((a: any, i: number) =>
                          a.historial_etapas?.length > 0 ? (
                            <div key={i}>
                              <p className="font-semibold text-sm text-foreground mb-1">{a.id_interno}</p>
                              <div className="space-y-1.5">
                                {(a.historial_etapas || []).map((h: any, j: number) => (
                                  <div key={j} className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary/30 flex-shrink-0" />
                                    <span className="font-mono">{h.fecha}</span>
                                    <span>—</span>
                                    <span>{h.desde}</span>
                                    <ArrowLeft size={10} className="text-muted-foreground -rotate-90" />
                                    <span>{h.hasta}</span>
                                    <span className="italic">({h.usuario})</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null
                        )}
                      </div>
                    </details>
                  </div>
                )}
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
  );
}
