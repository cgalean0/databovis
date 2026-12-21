import { animalNumber, formatAnimalId } from "../../../utils/ids";
import {
  ArrowLeft, Search, CheckCircle, Download,
} from "lucide-react";
import type { Ternero, EtapaGuachera, CambioEtapa, PesosGuachera } from "../../../types";
import { fmtDate, diasEnGuachera } from "../../../utils/dates";
import { STAGE_ORDER, STAGE_META, isDeslechado, nextStage } from "../../../utils/stages";
import { StageBadge } from "../../../components/ui/display";

interface GuacheraEtapasProps {
  ingresados: Ternero[];
  filteredIngresados: Ternero[];
  guacheraSearch: string;
  setGuacheraSearch: (v: string) => void;
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "exportar") => void;
  setServerTerneros: React.Dispatch<React.SetStateAction<Ternero[]>>;
  currentUser: { email: string; nombre: string } | null;
  setSelected: (t: Ternero | null) => void;
  expandedHistory: Set<string>;
  setExpandedHistory: React.Dispatch<React.SetStateAction<Set<string>>>;
  confirmChange: {
    ternero: Ternero;
    desde: EtapaGuachera | null | undefined;
    hasta: EtapaGuachera;
  } | null;
  setConfirmChange: (v: {
    ternero: Ternero;
    desde: EtapaGuachera | null | undefined;
    hasta: EtapaGuachera;
  } | null) => void;
  editIdentidad: Ternero | null;
  setEditIdentidad: (t: Ternero | null) => void;
  pesosGuachera: PesosGuachera[];
  setPesosGuachera: React.Dispatch<React.SetStateAction<PesosGuachera[]>>;
  exportarDeslechado: (t: Ternero) => void;
}

export default function GuacheraEtapas({
  ingresados,
  filteredIngresados,
  guacheraSearch,
  setGuacheraSearch,
  setGuacheraView,
  setServerTerneros,
  currentUser,
  setSelected,
  expandedHistory,
  setExpandedHistory,
  confirmChange,
  setConfirmChange,
  editIdentidad,
  setEditIdentidad,
  pesosGuachera,
  setPesosGuachera,
  exportarDeslechado,
}: GuacheraEtapasProps) {
  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="font-serif text-xl text-foreground">Gestión de Etapas</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Administrar etapas de los animales en guachera</p>
        </div>
        <button
          onClick={() => setGuacheraView("panel")}
          className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all"
        >
          <ArrowLeft size={14} /> Volver al Panel
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={guacheraSearch}
          onChange={e => setGuacheraSearch(e.target.value)}
          placeholder="Buscar por caravana, interno, botón RFID o vaca madre..."
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-card border border-border rounded-xl text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all"
        />
      </div>

      {/* Sin Asignar */}
      {(() => {
        const sinAsignar = ingresados.filter(t => !t.etapaActual);
        if (sinAsignar.length === 0) return null;
        return (
          <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-serif text-base text-foreground">Sin Asignar</h3>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{sinAsignar.length} animales</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {["Identificación", "Sexo", "Acción"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sinAsignar.map(t => {
                    const firstStage = STAGE_ORDER[t.sexo]?.[0] || null;
                    return (
                      <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(t)}</p>
                          {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">Btn {formatAnimalId(t.botonIdentificatorio)}</p>}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                        <td className="px-4 py-3">
                          {t.sexo === "H" ? (
                            <div className="flex gap-2">
                              {(["RECIBIDOR", "JAULAS"] as EtapaGuachera[]).map(stage => (
                                <button
                                  key={stage}
                                  onClick={() => {
                                    setServerTerneros(prev => prev.map(animal =>
                                      animal.id === t.id
                                        ? {
                                            ...animal,
                                            etapaActual: stage,
                                            historialEtapas: [
                                              ...(animal.historialEtapas || []),
                                              { fecha: new Date().toISOString(), usuario: currentUser?.email ?? "", desde: null, hasta: stage }
                                            ]
                                          }
                                        : animal
                                    ));
                                  }}
                                  className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-all"
                                >
                                  {STAGE_META[stage]?.label || stage}
                                </button>
                              ))}
                            </div>
                          ) : firstStage && (
                            <button
                              onClick={() => {
                                setServerTerneros(prev => prev.map(animal =>
                                  animal.id === t.id
                                    ? {
                                        ...animal,
                                        etapaActual: firstStage,
                                        historialEtapas: [
                                          ...(animal.historialEtapas || []),
                                          { fecha: new Date().toISOString(), usuario: currentUser?.email ?? "", desde: null, hasta: firstStage }
                                        ]
                                      }
                                    : animal
                                ));
                              }}
                              className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-all"
                            >
                              Asignar a {STAGE_META[firstStage]?.label || firstStage}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Stage table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted border-b border-border">
                {["Identificación", "Sexo", "Días en Guachera", "Etapa Actual", "Siguiente Etapa", "Acción"].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredIngresados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    {guacheraSearch ? "No se encontraron animales con ese criterio de búsqueda." : "No hay animales en guachera."}
                  </td>
                </tr>
              ) : (filteredIngresados.map(t => (
                <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                  <td
                    className="px-4 py-3 cursor-pointer hover:bg-primary/5 transition-colors rounded-l-lg"
                    onClick={() => setEditIdentidad(t)}
                  >
                    <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(t)}</p>
                    {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">Btn {formatAnimalId(t.botonIdentificatorio)}</p>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {t.fechaIngresoGuachera ? `${diasEnGuachera(t.fechaIngresoGuachera)} días` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {t.etapaActual ? <StageBadge etapa={t.etapaActual} /> : <span className="text-muted-foreground text-xs">Sin asignar</span>}
                  </td>
                  <td className="px-4 py-3">
                    {t.etapaActual && !isDeslechado(t.etapaActual) ? (
                      (() => {
                        const next = nextStage(t.sexo, t.etapaActual);
                        return next ? (
                          <button
                            onClick={() => setConfirmChange({ ternero: t, desde: t.etapaActual, hasta: next })}
                            className="tap-target px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-xs font-medium hover:bg-amber-200 transition-all whitespace-nowrap"
                          >
                            Avanzar a {STAGE_META[next]?.label ?? next}
                          </button>
                        ) : null;
                      })()
                    ) : !t.etapaActual ? (
                      t.sexo === "H" ? (
                        <div className="flex gap-2">
                          {(["RECIBIDOR", "JAULAS"] as EtapaGuachera[]).map(stage => (
                            <button
                              key={stage}
                              onClick={() => setConfirmChange({ ternero: t, desde: null, hasta: stage })}
                              className="tap-target px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-200 transition-all whitespace-nowrap"
                            >
                              {STAGE_META[stage]?.label || stage}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            const firstStage = STAGE_ORDER[t.sexo]?.[0] as EtapaGuachera | undefined;
                            if (firstStage) setConfirmChange({ ternero: t, desde: null, hasta: firstStage });
                          }}
                          className="tap-target px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-200 transition-all whitespace-nowrap"
                        >
                          RECIBIDOR
                        </button>
                      )
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle size={12} /> Deslechado
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {t.historialEtapas && t.historialEtapas.length > 0 && (
                        <button
                          onClick={() => {
                            const next = new Set(expandedHistory);
                            if (next.has(t.id)) next.delete(t.id); else next.add(t.id);
                            setExpandedHistory(next);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            expandedHistory.has(t.id)
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          }`}
                        >
                          {expandedHistory.has(t.id) ? "Ocultar" : "Historial"}
                        </button>
                      )}
                      {t.etapaActual && isDeslechado(t.etapaActual) && (
                        <button
                          onClick={() => exportarDeslechado(t)}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200 transition-all"
                        >
                          <Download size={11} /> Exportar JSON
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expanded history sections */}
      {ingresados.filter(t => expandedHistory.has(t.id)).map(t => (
        <div key={`hist-${t.id}`} className="mt-3 bg-card border border-border rounded-xl overflow-hidden">
          <div className="bg-muted px-5 py-3 border-b border-border flex items-center justify-between">
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              Historial de Etapas — {animalNumber(t)}
            </p>
            <span className="font-mono text-xs text-muted-foreground">{t.historialEtapas?.length ?? 0} cambios</span>
          </div>
          <div className="p-5 space-y-3">
            {(t.historialEtapas ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin cambios registrados.</p>
            ) : ((t.historialEtapas ?? []).map((c, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-primary/30 flex-shrink-0" />
                <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">{fmtDate(c.fecha)}</span>
                <span className="text-xs text-muted-foreground">por</span>
                <span className="font-mono text-xs text-foreground">{c.usuario.split("@")[0]}</span>
                {c.desde ? (
                  <span className="flex items-center gap-1.5">
                    <StageBadge etapa={c.desde} />
                    <ArrowLeft size={12} className="text-muted-foreground -rotate-90" />
                    <StageBadge etapa={c.hasta} />
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">→</span>
                    <StageBadge etapa={c.hasta} />
                    <span className="text-xs text-muted-foreground italic">(asignación inicial)</span>
                  </span>
                )}
              </div>
            )))}
          </div>
        </div>
      ))}

      {/* Confirm change dialog */}
      {confirmChange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setConfirmChange(null)} />
          <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-md mx-4 border border-border p-6">
            <h3 className="font-serif font-bold text-lg text-foreground mb-4">Confirmar Cambio de Etapa</h3>
            <div className="bg-muted rounded-xl p-4 space-y-3 mb-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Animal</span>
                <span className="font-semibold text-foreground">{animalNumber(confirmChange.ternero)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Etapa Actual</span>
                <div>{confirmChange.desde ? <StageBadge etapa={confirmChange.desde} /> : <span className="text-muted-foreground text-xs italic">Sin asignar</span>}</div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Nueva Etapa</span>
                <StageBadge etapa={confirmChange.hasta} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Fecha</span>
                <span className="font-mono text-sm text-foreground">{new Date().toLocaleDateString("es-AR")}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmChange(null)}
                className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const record: CambioEtapa = {
                    fecha: new Date().toISOString(),
                    usuario: currentUser?.email ?? "",
                    desde: confirmChange.desde ?? null,
                    hasta: confirmChange.hasta,
                  };
                  setServerTerneros(prev => prev.map(a =>
                    a.id === confirmChange.ternero.id
                      ? { ...a, etapaActual: confirmChange.hasta, historialEtapas: [...(a.historialEtapas ?? []), record] }
                      : a
                  ));
                  setSelected(prev => prev?.id === confirmChange.ternero.id
                    ? { ...prev, etapaActual: confirmChange.hasta, historialEtapas: [...(prev.historialEtapas ?? []), record] }
                    : prev
                  );
                  setConfirmChange(null);
                }}
                className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all"
              >
                Confirmar Cambio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit identity dialog */}
      {editIdentidad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEditIdentidad(null)} />
          <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-lg mx-4 border border-border p-6">
            <h3 className="font-serif font-bold text-lg text-foreground mb-4">
              Editar Identidad — {animalNumber(editIdentidad)}
            </h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Botón RFID</label>
                <input
                  value={editIdentidad.botonIdentificatorio}
                  onChange={e => setEditIdentidad(prev => prev ? { ...prev, botonIdentificatorio: e.target.value } : null)}
                  placeholder="XXXXX-XXXXXXXXXX"
                  className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                />
                <p className="font-mono text-[11px] text-muted-foreground mt-1">Formato esperado: XXXXX-XXXXXXXXXX</p>
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Caravana</label>
                <input
                  value={editIdentidad.caravana}
                  onChange={e => setEditIdentidad(prev => prev ? { ...prev, caravana: e.target.value } : null)}
                  className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Vaca Madre</label>
                <input
                  value={formatAnimalId(editIdentidad.vacaMadre)}
                  onChange={e => setEditIdentidad(prev => prev ? { ...prev, vacaMadre: e.target.value } : null)}
                  className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Sexo</label>
                  <p className="px-3 py-2 bg-muted rounded-lg text-foreground text-sm font-medium">{editIdentidad.sexo === "M" ? "Macho" : "Hembra"}</p>
                </div>
                <div className="flex-1">
                  <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Fecha de Nacimiento</label>
                  <input
                    type="date"
                    value={editIdentidad.fechaNacimiento?.slice(0, 10) ?? ""}
                    onChange={e => setEditIdentidad(prev => {
                      if (!prev) return null;
                      const current = prev.fechaNacimiento || "";
                      const timePart = current.includes("T") ? current.slice(11) : "00:00:00";
                      return { ...prev, fechaNacimiento: `${e.target.value}T${timePart}` };
                    })}
                    className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Hora de Parto</label>
                  <input
                    type="time"
                    value={editIdentidad.horaParto ?? ""}
                    onChange={e => setEditIdentidad(prev => prev ? { ...prev, horaParto: e.target.value } : null)}
                    className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                  />
                </div>
                <div className="flex-1">
                  <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Tipo de Parto</label>
                  <select
                    value={editIdentidad.tipoParto ?? "A1"}
                    onChange={e => setEditIdentidad(prev => prev ? { ...prev, tipoParto: e.target.value } : null)}
                    className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                  >
                    <option value="A1">A1</option>
                    <option value="A2">A2</option>
                    <option value="A3">A3</option>
                    <option value="F">F</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setEditIdentidad(null)}
                className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setServerTerneros(prev => prev.map(t =>
                    t.id === editIdentidad.id ? { ...t, ...editIdentidad } : t
                  ));
                  setEditIdentidad(null);
                }}
                className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Peso y Ganancia Diaria ═══ */}
      <div className="bg-card border border-border rounded-xl overflow-hidden mt-8 mb-6">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h3 className="font-serif text-base text-foreground">Peso y Ganancia Diaria</h3>
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {ingresados.length} animales en guachera
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted border-b border-border">
                {["Identificación", "Sexo", "Peso Ingreso (kg)", "Peso Actual (kg)", "GDP (kg/día)"].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ingresados.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-muted-foreground text-sm">
                  No hay animales en guachera.
                </td></tr>
              ) : (ingresados.map(t => {
                const pesoRecord = pesosGuachera.find(p => p.terneroId === t.id);
                const pesoIngreso = pesoRecord?.pesoIngreso ?? null;
                const pesoPreDesleche = pesoRecord?.pesoPreDesleche ?? null;
                const fechaIngresoPeso = pesoRecord?.fechaIngreso ?? (t.fechaIngresoGuachera || "");
                const fechaPreDeslechePeso = pesoRecord?.fechaPreDesleche ?? null;

                let gdp: number | null = null;
                if (pesoIngreso !== null && pesoPreDesleche !== null && fechaPreDeslechePeso) {
                  const dias = Math.round(
                    (new Date(fechaPreDeslechePeso).getTime() - new Date(fechaIngresoPeso).getTime()) / 86_400_000
                  );
                  if (dias > 0) gdp = (pesoPreDesleche - pesoIngreso) / dias;
                }

                const updatePeso = (field: "pesoIngreso" | "pesoPreDesleche", value: number | null) => {
                  setPesosGuachera(prev => {
                    const existing = prev.findIndex(p => p.terneroId === t.id);
                    const now = new Date().toISOString();
                    const entry: PesosGuachera = {
                      terneroId: t.id,
                      pesoIngreso: field === "pesoIngreso" ? (value ?? 0) : (pesoIngreso ?? 0),
                      pesoPreDesleche: field === "pesoPreDesleche" ? value : (pesoPreDesleche ?? null),
                      fechaIngreso: field === "pesoIngreso" ? now : (fechaIngresoPeso || now),
                      fechaPreDesleche: field === "pesoPreDesleche" ? now : (fechaPreDeslechePeso ?? null),
                    };
                    if (existing >= 0) {
                      const next = [...prev];
                      next[existing] = entry;
                      return next;
                    }
                    return [...prev, entry];
                  });
                };

                return (
                  <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(t)}</p>
                      <p className="font-mono text-xs text-muted-foreground">{formatAnimalId(t.vacaMadre)}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={pesoIngreso ?? ""}
                        onChange={e => updatePeso("pesoIngreso", e.target.value ? parseFloat(e.target.value) : null)}
                        placeholder="—"
                        className="w-24 px-2.5 py-1.5 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={pesoPreDesleche ?? ""}
                        onChange={e => updatePeso("pesoPreDesleche", e.target.value ? parseFloat(e.target.value) : null)}
                        placeholder="—"
                        className="w-24 px-2.5 py-1.5 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </td>
                    <td className="px-4 py-3">
                      {gdp !== null ? (
                        <span className={`font-mono text-sm font-bold ${gdp >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                          {gdp.toFixed(3)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
