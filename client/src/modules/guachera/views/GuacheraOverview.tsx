import { useState } from "react";
import {
  RefreshCw, Droplets, BarChart2, Download, Activity, CheckCircle2, AlertTriangle, LogOut,
} from "lucide-react";
import type { Ternero } from "../../../types";
import { diasEnGuachera } from "../../../utils/dates";
import { STAGE_META, getSemanaActual } from "../../../utils/stages";
import { CONSUMO_HEMBRAS, CONSUMO_MACHOS } from "../../../utils/consumption";
import { StageBadge } from "../../../components/ui/display";
import ExitDialog from "../components/ExitDialog";
import type { ExitReadiness } from "../hooks/useGuacheraState";
import { isBackendId } from "../../../utils/ids";
import GuacheraTransferQueue from "./GuacheraTransferQueue";
import { UseTransferQueueReturn } from "../hooks/useTransferQueue";
import { formatAnimalId } from "../../../utils/ids";

interface GuacheraOverviewProps {
  ingresados: Ternero[];
  jaulasOcupadas: number;
  jaulasCapacidad: number;
  corralesOcupados: number;
  corralesCapacidad: number;
  corralesTernerosPorGrupo: number;
  guacheraOverviewView: "etapa" | "semana";
  setGuacheraOverviewView: (v: "etapa" | "semana") => void;
  overviewFilterEtapa: string;
  setOverviewFilterEtapa: (v: string) => void;
  overviewFilterSexo: string;
  setOverviewFilterSexo: (v: string) => void;
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "exportar") => void;
  // Egreso de Guachera (feature 005) — optional so other callers keep working.
  exitReadiness?: Record<string, ExitReadiness>;
  exitReadinessLoading?: boolean;
  exitReadinessError?: string | null;
  exitingId?: string | null;
  exitError?: string | null;
  onExit?: (id: string) => Promise<boolean>;
  onClearExitError?: () => void;
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "exportar") => void;
  onRequestDeath: (t: Ternero) => void;
  transferQueue: UseTransferQueueReturn;
  currentUser: { email: string; nombre: string; } | null;
}

export default function GuacheraOverview({
  ingresados,
  jaulasOcupadas,
  jaulasCapacidad,
  corralesOcupados,
  corralesCapacidad,
  corralesTernerosPorGrupo,
  guacheraOverviewView,
  setGuacheraOverviewView,
  overviewFilterEtapa,
  setOverviewFilterEtapa,
  overviewFilterSexo,
  setOverviewFilterSexo,
  setGuacheraView,
  exitReadiness = {},
  exitReadinessLoading = false,
  exitReadinessError = null,
  exitingId = null,
  exitError = null,
  onExit = async () => false,
  onClearExitError = () => { },
  onRequestDeath,
  transferQueue,
  currentUser
}: GuacheraOverviewProps) {
  // ── Egreso de Guachera (feature 005) ──────────────────────────
  const [exitTarget, setExitTarget] = useState<Ternero | null>(null);
  const [exitSuccess, setExitSuccess] = useState<string | null>(null);

  function openExit(t: Ternero) {
    setExitSuccess(null);
    onClearExitError();
    setExitTarget(t);
  }

  async function handleExit(id: string): Promise<boolean> {
    const ok = await onExit(id);
    if (ok) {
      const label = exitTarget?.caravana || exitTarget?.senasaId || id;
      setExitSuccess(`Ternero egresado: ${label}.`);
    }
    return ok;
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-serif text-xl text-foreground">Vista General de Guachera</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{ingresados.length} animales en guachera</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setGuacheraView("litros")}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
          >
            <Droplets size={14} /> Sistema de Litros
          </button>
          <button
            onClick={() => setGuacheraView("gestion-etapas")}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
          >
            <RefreshCw size={14} /> Gestionar Etapas
          </button>
          <button
            onClick={() => setGuacheraView("exportar")}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
          >
            <Download size={14} /> Exportar / Importar
          </button>
        </div>
      </div>

      {/* Capacity cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {([
          { label: "Jaulas", ocupados: jaulasOcupadas, capacidad: jaulasCapacidad },
          { label: "Corrales", ocupados: corralesOcupados, capacidad: corralesCapacidad },
        ] as const).map(({ label, ocupados, capacidad }) => {
          const pct = capacidad > 0 ? ocupados / capacidad : 0;
          const bg = pct >= 1 ? "bg-red-50 border-red-300" : pct >= 0.8 ? "bg-amber-50 border-amber-300" : "bg-emerald-50 border-emerald-300";
          const txt = pct >= 1 ? "text-red-800" : pct >= 0.8 ? "text-amber-800" : "text-emerald-800";
          const libres = capacidad - ocupados;
          return (
            <div key={label} className={`${bg} ${txt} border-2 rounded-xl p-5`}>
              <p className="text-sm font-medium mb-3">{label}</p>
              <p className="font-serif text-4xl font-bold">{ocupados} / {capacidad}</p>
              <p className="font-mono text-xs mt-1 uppercase tracking-wider">
                {libres > 0 ? `${libres} libre${libres !== 1 ? "s" : ""}` : "Sin espacios libres"}
              </p>
            </div>
          );
        })}
      </div>

      {/* Alertas de Capacidad */}
      {(() => {
        const jaulaPct = jaulasCapacidad > 0 ? jaulasOcupadas / jaulasCapacidad : 0;
        const corralPct = corralesCapacidad > 0 ? corralesOcupados / corralesCapacidad : 0;
        const jaulaLibres = jaulasCapacidad - jaulasOcupadas;
        const corralLibres = corralesCapacidad - corralesOcupados;
        const alerts: { type: string; msg: string }[] = [];
        if (jaulaPct >= 1) alerts.push({ type: "red", msg: `Sin jaulas disponibles. No se pueden ingresar más hembras.` });
        else if (jaulaPct >= 0.8) alerts.push({ type: "amber", msg: `Jaulas casi llenas. Quedan ${jaulaLibres} disponible${jaulaLibres !== 1 ? "s" : ""}.` });
        if (corralPct >= 1) alerts.push({ type: "red", msg: `Sin corrales disponibles.` });
        else if (corralPct >= 0.8) alerts.push({ type: "amber", msg: `Corrales casi llenos. Quedan ${corralLibres} disponible${corralLibres !== 1 ? "s" : ""}.` });
        if (alerts.length === 0) return null;
        return (
          <div className="mb-6 space-y-2">
            {alerts.map((a, i) => (
              <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border ${a.type === "red" ? "bg-red-50 border-red-200 text-red-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
                <span className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${a.type === "red" ? "bg-red-500" : "bg-amber-500"}`} />
                <p className="text-sm font-medium">{a.msg}</p>
              </div>
            ))}
          </div>
        );
      })()}

      { /* INGRESOS PROXIMOS */}
      <div className="w-full mb-6 space-y-2">
        <GuacheraTransferQueue queue={transferQueue} currentUser={currentUser}/>
      </div>

      {/* ── VIEW SELECTOR ── */}
      <div className="flex items-center gap-3 mb-6">
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Vista:</span>
        <div className="flex rounded-xl border border-border overflow-hidden">
          <button
            onClick={() => setGuacheraOverviewView("etapa")}
            className={`px-4 py-2 text-sm font-semibold transition-all ${
              guacheraOverviewView === "etapa"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            Por Etapa
          </button>
          <button
            onClick={() => setGuacheraOverviewView("semana")}
            className={`px-4 py-2 text-sm font-semibold transition-all ${
              guacheraOverviewView === "semana"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            Por Semana
          </button>
        </div>
        <button
          onClick={() => {}}
          className="flex items-center gap-1.5 px-3 py-2 bg-card border border-border text-muted-foreground rounded-xl text-xs font-medium hover:text-foreground hover:bg-muted transition-all"
        >
          <RefreshCw size={13} /> Refrescar
        </button>
      </div>

      {guacheraOverviewView === "etapa" ? (
        /* ── VISTA POR ETAPA ── */
        <>
          {/* HEMBRAS summary */}
          {(() => {
            const hembras = ingresados.filter(t => t.sexo === "H");
            return (
              <div className="mb-5">
                <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                  Hembras <span className="font-normal normal-case tracking-normal text-foreground">({hembras.length} animales)</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(["JAULAS", "TRANSICION", "DESLECHADA"] as const).map(stage => {
                    const animals = ingresados.filter(t => t.sexo === "H" && t.etapaActual === stage);
                    const capacity = stage === "JAULAS" ? jaulasCapacidad : null;
                    const pct = capacity ? animals.length / capacity : 0;
                    return (
                      <div key={stage} className={`bg-card border border-border rounded-xl p-4 ${animals.length === 0 ? "opacity-40" : ""}`}>
                        <div className="flex items-center justify-between mb-2">
                          <StageBadge etapa={stage} />
                          <span className="font-mono text-lg font-bold text-foreground">{animals.length}</span>
                        </div>
                        {stage === "JAULAS" && capacity && (
                          <p className={`font-mono text-xs ${pct >= 1 ? "text-red-600" : pct >= 0.8 ? "text-amber-600" : "text-emerald-600"}`}>
                            {pct >= 1 ? "Sin espacios libres" : `${capacity - animals.length} libre${capacity - animals.length !== 1 ? "s" : ""}`} · {animals.length}/{capacity}
                          </p>
                        )}
                        {stage === "TRANSICION" && (
                          <p className="font-mono text-xs text-amber-600">{animals.length > 0 ? "Próximo cambio" : "Sin animales"}</p>
                        )}
                        {stage === "DESLECHADA" && (
                          <p className="font-mono text-xs text-emerald-600">{animals.length > 0 ? "Listas para salir" : "Sin animales"}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* MACHOS summary */}
          {(() => {
            const machos = ingresados.filter(t => t.sexo === "M");
            return (
              <div className="mb-5">
                <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                  Machos <span className="font-normal normal-case tracking-normal text-foreground">({machos.length} animales)</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(["RECIBIDOR", "CORRAL", "DESLECHADO"] as const).map(stage => {
                    const animals = ingresados.filter(t => t.sexo === "M" && t.etapaActual === stage);
                    const capacity = stage === "CORRAL" ? corralesCapacidad : null;
                    const corralCount = corralesTernerosPorGrupo > 0 ? Math.ceil(animals.length / corralesTernerosPorGrupo) : 0;
                    const pct = capacity ? corralCount / capacity : 0;
                    return (
                      <div key={stage} className={`bg-card border border-border rounded-xl p-4 ${animals.length === 0 ? "opacity-40" : ""}`}>
                        <div className="flex items-center justify-between mb-2">
                          <StageBadge etapa={stage} />
                          <span className="font-mono text-lg font-bold text-foreground">{animals.length}</span>
                        </div>
                        {stage === "CORRAL" && capacity && (
                          <p className={`font-mono text-xs ${pct >= 1 ? "text-red-600" : pct >= 0.8 ? "text-amber-600" : "text-emerald-600"}`}>
                            {corralCount}/{capacity} corrales · {corralesTernerosPorGrupo} c/u
                          </p>
                        )}
                        {stage === "RECIBIDOR" && (
                          <p className="font-mono text-xs text-emerald-600">{animals.length > 0 ? "En crecimiento" : "Sin animales"}</p>
                        )}
                        {stage === "DESLECHADO" && (
                          <p className="font-mono text-xs text-emerald-600">{animals.length > 0 ? "Listos para salir" : "Sin animales"}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Egreso feedback (inline, no global toasts) */}
          {exitSuccess && (
            <div className="mb-4 flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 text-sm">
              <CheckCircle2 size={15} className="mt-0.5 flex-shrink-0" />
              <span>{exitSuccess}</span>
            </div>
          )}
          {exitReadinessError && (
            <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 text-sm">
              <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
              <span>{exitReadinessError} El egreso sigue disponible.</span>
            </div>
          )}

          {/* Filterable animal list */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif text-base text-foreground">Lista de Animales</h3>
                <span className="font-mono text-xs text-muted-foreground">{ingresados.length} en guachera</span>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={overviewFilterEtapa}
                  onChange={e => setOverviewFilterEtapa(e.target.value)}
                  className="px-3 py-1.5 bg-muted border border-border rounded-lg text-xs text-foreground font-medium focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="todas">Todas las etapas</option>
                  {(["RECIBIDOR", "JAULAS", "TRANSICION", "CORRAL", "DESLECHADA", "DESLECHADO"] as const).map(s => (
                    <option key={s} value={s}>{STAGE_META[s]?.label || s}</option>
                  ))}
                  <option value="sin-etapa">Sin etapa</option>
                </select>
                <select
                  value={overviewFilterSexo}
                  onChange={e => setOverviewFilterSexo(e.target.value)}
                  className="px-3 py-1.5 bg-muted border border-border rounded-lg text-xs text-foreground font-medium focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="todos">Todos los sexos</option>
                  <option value="H">Hembras</option>
                  <option value="M">Machos</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {["Caravana", "Etapa", "Sexo", "Semana", "Días en Guachera", "Egreso"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(() => {
                    let filtered = [...ingresados];
                    if (overviewFilterEtapa === "sin-etapa") filtered = filtered.filter(t => !t.etapaActual);
                    else if (overviewFilterEtapa !== "todas") filtered = filtered.filter(t => t.etapaActual === overviewFilterEtapa);
                    if (overviewFilterSexo !== "todos") filtered = filtered.filter(t => t.sexo === overviewFilterSexo);
                    if (filtered.length === 0) return (
                      <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground text-sm">No se encontraron animales con esos filtros.</td></tr>
                    );
                    return filtered.map(t => (
                      <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-foreground text-sm">{t.caravana ? formatAnimalId(t.caravana) : t.id}</p>
                          <p className="font-mono text-xs text-muted-foreground">{t.vacaMadre ? formatAnimalId(t.vacaMadre) : "--"}</p>
                        </td>
                        <td className="px-4 py-3">{t.etapaActual ? <StageBadge etapa={t.etapaActual} /> : <span className="text-xs text-muted-foreground italic">Sin etapa</span>}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? getSemanaActual(t.fechaIngresoGuachera) : "—"}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? `${diasEnGuachera(t.fechaIngresoGuachera)}d` : "—"}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1.5 items-start">
                            {(() => {
                              const readiness = exitReadiness[t.id];
                              if (readiness) {
                                return (
                                  <>
                                    <span
                                      className={`inline-block font-mono text-[11px] font-semibold tracking-widest px-2 py-0.5 rounded border ${
                                        readiness.readyForExit
                                          ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                          : "bg-slate-100 text-slate-600 border-slate-300"
                                      }`}
                                    >
                                      {readiness.readyForExit ? "Listo para egreso" : "En espera"}
                                    </span>
                                    <span className="font-mono text-[10px] text-muted-foreground">{readiness.days}d en Guachera</span>
                                  </>
                                );
                              }
                              if (exitReadinessLoading) {
                                return <span className="text-xs text-muted-foreground italic">Consultando…</span>;
                              }
                              return <span className="text-xs text-muted-foreground italic">—</span>;
                            })()}
                            <button
                              type="button"
                              onClick={() => openExit(t)}
                              disabled={exitingId !== null}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <LogOut size={12} /> {exitingId === t.id ? "Egresando…" : "Egresar"}
                            </button>
                          </div>
                          {/* Only a backend calf can be given a death: a seed id would answer 404. */}
                          {isBackendId(t.id) ? (
                            <button
                              onClick={() => onRequestDeath(t)}
                              className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100 transition-all"
                            >
                              <AlertTriangle size={11} /> Registrar muerte
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">Sin conexión con la base</span>
                          )}
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* ── VISTA POR SEMANA ── */
        <>
          {/* Current week info */}
          {(() => {
            const now = new Date();
            const dayOfWeek = now.getDay();
            const tuesdayOffset = dayOfWeek <= 2 ? (dayOfWeek === 0 ? 5 : dayOfWeek - 2) : dayOfWeek - 9;
            const thisTuesday = new Date(now);
            thisTuesday.setDate(now.getDate() - tuesdayOffset);
            const nextTuesday = new Date(thisTuesday);
            nextTuesday.setDate(thisTuesday.getDate() + 7);
            const enLeche = ingresados.filter(t =>
              ["JAULAS", "TRANSICION", "CORRAL"].includes(t.etapaActual || "")
            ).length;
            return (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-800">Semana de Consumo</p>
                    <p className="font-serif text-lg font-bold text-blue-900 mt-0.5">
                      {thisTuesday.toLocaleDateString("es-AR", { day: "2-digit", month: "long" })} — {nextTuesday.toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-blue-600 uppercase tracking-wider">
                      {enLeche} animales en lactancia
                    </p>
                    <p className="font-mono text-xs text-blue-500 mt-0.5">
                      Próximo cambio: {nextTuesday.toLocaleDateString("es-AR", { weekday: "long", day: "2-digit", month: "long" })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* HEMBRAS week table */}
          <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-serif text-base text-foreground">Hembras — Consumo por Semana</h3>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                {ingresados.filter(t => t.sexo === "H" && (t.etapaActual === "JAULAS" || t.etapaActual === "TRANSICION")).length} en lactancia
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {["Semana", "Animales", "Lts/toma", "Lts/día", "Estado"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[1,2,3,4,5,6,7,8].map(sem => {
                    const animals = ingresados.filter(t =>
                      t.sexo === "H"
                      && (t.etapaActual === "JAULAS" || t.etapaActual === "TRANSICION")
                      && t.fechaIngresoGuachera
                      && getSemanaActual(t.fechaIngresoGuachera) === sem
                    );
                    const c = CONSUMO_HEMBRAS[sem] || CONSUMO_HEMBRAS[8];
                    const animalCount = animals.length;
                    const totalLtsDia = animalCount * c.porDia;
                    let estado = "Vacío";
                    let estadoCls = "text-gray-400";
                    if (animalCount > 0) {
                      estado = "OK";
                      estadoCls = "text-emerald-600";
                      if (sem >= 6) { estado = "Próximo"; estadoCls = "text-amber-600"; }
                    }
                    return (
                      <tr key={sem} className={`hover:bg-muted/50 transition-colors ${animalCount === 0 ? "opacity-40" : ""}`}>
                        <td className="px-4 py-3 font-mono text-sm font-semibold text-foreground">S{sem}</td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">{animalCount}</td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">{c.porToma.toFixed(1)}</td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">{totalLtsDia.toFixed(1)}</td>
                        <td className={`px-4 py-3 font-mono text-xs font-semibold ${estadoCls}`}>{estado}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MACHOS week table */}
          <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-serif text-base text-foreground">Machos — Consumo por Semana</h3>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                {(() => {
                  const mc = ingresados.filter(t => t.sexo === "M" && t.etapaActual === "CORRAL");
                  const cols = corralesTernerosPorGrupo > 0 ? Math.ceil(mc.length / corralesTernerosPorGrupo) : 0;
                  return `${mc.length} en corral · ${cols} corrales`;
                })()}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {["Semana", "Corrales", "Lts/corral", "Lts/día", "Estado"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[1,2,3,4,5,6,7,8,9].map(sem => {
                    const animals = ingresados.filter(t =>
                      t.sexo === "M"
                      && t.etapaActual === "CORRAL"
                      && t.fechaIngresoGuachera
                      && getSemanaActual(t.fechaIngresoGuachera) === sem
                    );
                    const c = CONSUMO_MACHOS[sem] || CONSUMO_MACHOS[9];
                    const animalCount = animals.length;
                    const corralCount = corralesTernerosPorGrupo > 0 ? Math.ceil(animalCount / corralesTernerosPorGrupo) : 0;
                    const totalLtsDia = corralCount * c.porDia;
                    let estado = "Vacío";
                    let estadoCls = "text-gray-400";
                    if (animalCount > 0) {
                      estado = "OK";
                      estadoCls = "text-emerald-600";
                      if (sem >= 7) { estado = "Próximo"; estadoCls = "text-amber-600"; }
                    }
                    return (
                      <tr key={sem} className={`hover:bg-muted/50 transition-colors ${animalCount === 0 ? "opacity-40" : ""}`}>
                        <td className="px-4 py-3 font-mono text-sm font-semibold text-foreground">S{sem}</td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">{corralCount}</td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">{c.porToma.toFixed(1)}</td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">{totalLtsDia.toFixed(1)}</td>
                        <td className={`px-4 py-3 font-mono text-xs font-semibold ${estadoCls}`}>{estado}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Total Leche Necesaria */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-5">
            <h3 className="font-serif text-base text-foreground mb-3">Total Leche Necesaria (Mañana + Tarde)</h3>
            {(() => {
              const hembrasEnLeche = ingresados.filter(t =>
                t.sexo === "H" && (t.etapaActual === "JAULAS" || t.etapaActual === "TRANSICION") && t.fechaIngresoGuachera
              );
              const machosEnCorral = ingresados.filter(t =>
                t.sexo === "M" && t.etapaActual === "CORRAL" && t.fechaIngresoGuachera
              );
              const totalHembrasDia = hembrasEnLeche.reduce((sum, t) => {
                const sem = getSemanaActual(t.fechaIngresoGuachera!);
                return sum + (CONSUMO_HEMBRAS[sem] || CONSUMO_HEMBRAS[8]).porDia;
              }, 0);
              let totalMachosDia = 0;
              if (machosEnCorral.length > 0) {
                const avgSem = Math.round(
                  machosEnCorral.reduce((s, t) => s + getSemanaActual(t.fechaIngresoGuachera!), 0) / machosEnCorral.length
                );
                const c = CONSUMO_MACHOS[avgSem] || CONSUMO_MACHOS[9];
                const corralCount = corralesTernerosPorGrupo > 0 ? Math.ceil(machosEnCorral.length / corralesTernerosPorGrupo) : 0;
                totalMachosDia = corralCount * c.porDia;
              }
              const total = totalHembrasDia + totalMachosDia;
              const mediaToma = total / 2;
              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-amber-700">Hembras</p>
                      <p className="font-serif text-3xl font-bold text-amber-900">{totalHembrasDia.toFixed(1)} <span className="font-mono text-sm font-normal text-amber-700">L/día</span></p>
                    </div>
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-amber-700">Machos</p>
                      <p className="font-serif text-3xl font-bold text-amber-900">{totalMachosDia.toFixed(1)} <span className="font-mono text-sm font-normal text-amber-700">L/día</span></p>
                    </div>
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-amber-700">Total</p>
                      <p className="font-serif text-3xl font-bold text-amber-900">{total.toFixed(1)} <span className="font-mono text-sm font-normal text-amber-700">L/día</span></p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-amber-200 flex items-center gap-6">
                    <p className="font-mono text-sm text-amber-800">Mañana: <span className="font-bold">{mediaToma.toFixed(1)} L</span></p>
                    <p className="font-mono text-sm text-amber-800">Tarde: <span className="font-bold">{mediaToma.toFixed(1)} L</span></p>
                  </div>
                </>
              );
            })()}
          </div>
        </>
      )}

      {exitTarget && (
        <ExitDialog
          ternero={exitTarget}
          readiness={exitReadiness[exitTarget.id] ?? null}
          submitting={exitingId !== null}
          error={exitError}
          onClose={() => setExitTarget(null)}
          onConfirm={handleExit}
          onClearError={onClearExitError}
        />
      )}
    </div>
  );
}
