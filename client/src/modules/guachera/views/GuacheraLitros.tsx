import {
  ArrowLeft, Droplets, BarChart2, CheckCircle, Clock,
} from "lucide-react";
import type { Ternero, RegistroLeche } from "../../../types";
import { getSemanaActual, getSemanaAjustada } from "../../../utils/stages";
import { CONSUMO_HEMBRAS, CONSUMO_MACHOS } from "../../../utils/consumption";

interface GuacheraLitrosProps {
  ingresados: Ternero[];
  corralesTernerosPorGrupo: number;
  setGuacheraView: (v: "panel" | "gestion-etapas" | "litros" | "stock" | "exportar" | "farmacia") => void;
  atrasados: Record<string, number>;
  setAtrasados: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  registrosLeche: RegistroLeche[];
  setRegistrosLeche: React.Dispatch<React.SetStateAction<RegistroLeche[]>>;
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
}

export default function GuacheraLitros({
  ingresados,
  corralesTernerosPorGrupo,
  setGuacheraView,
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
}: GuacheraLitrosProps) {
  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-serif text-xl text-foreground">Sistema de Litros</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Consumo de leche por toma, registro diario y pesos</p>
        </div>
        <button
          onClick={() => setGuacheraView("panel")}
          className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all"
        >
          <ArrowLeft size={14} /> Volver al Panel
        </button>
      </div>

      {/* ═══ A. Resumen de Consumo por Toma ═══ */}
      {(() => {
        const hembrasEnLeche = ingresados.filter(t =>
          t.sexo === "H"
          && (t.etapaActual === "JAULAS" || t.etapaActual === "TRANSICION")
          && t.fechaIngresoGuachera
        );
        const machosEnCorral = ingresados.filter(t =>
          t.sexo === "M" && t.etapaActual === "CORRAL" && t.fechaIngresoGuachera
        );
        const machosEnRecibidor = ingresados.filter(t =>
          t.sexo === "M" && t.etapaActual === "RECIBIDOR" && t.fechaIngresoGuachera
        );
        const corrales = corralesTernerosPorGrupo > 0
          ? Math.ceil(machosEnCorral.length / corralesTernerosPorGrupo)
          : 0;

        // All calculations are POR TOMA (not per day)
        const totalHembras = hembrasEnLeche.reduce((sum, t) => {
          const semana = getSemanaAjustada(t.fechaIngresoGuachera!, atrasados[t.id] || 0);
          const c = CONSUMO_HEMBRAS[semana] || CONSUMO_HEMBRAS[8];
          return sum + c.porToma;
        }, 0);

        let totalMachos = 0;
        if (machosEnCorral.length > 0 && corrales > 0) {
          const avgSem = Math.round(
            machosEnCorral.reduce((s, t) => s + getSemanaActual(t.fechaIngresoGuachera!), 0)
            / machosEnCorral.length
          );
          const c = CONSUMO_MACHOS[avgSem] || CONSUMO_MACHOS[9];
          totalMachos = corrales * c.porToma;
        }
        // RECIBIDOR consumption: fixed 2 liters per toma
        totalMachos += machosEnRecibidor.length * 2;

        return (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5">
              <p className="text-sm font-medium text-blue-700 mb-2 flex items-center gap-2">
                <Droplets size={16} /> Hembras
              </p>
              <p className="font-serif text-4xl font-bold text-blue-900">{totalHembras.toFixed(1)}</p>
              <p className="font-mono text-xs mt-1 text-blue-600 uppercase tracking-wider">
                Litros/toma ({hembrasEnLeche.length} animals)
              </p>
            </div>
            <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-5">
              <p className="text-sm font-medium text-amber-700 mb-2 flex items-center gap-2">
                <Droplets size={16} /> Machos
              </p>
              <p className="font-serif text-4xl font-bold text-amber-900">{totalMachos.toFixed(1)}</p>
              <p className="font-mono text-xs mt-1 text-amber-600 uppercase tracking-wider">
                Litros/toma ({machosEnRecibidor.length} en recibidor · {corrales} corrales)
              </p>
            </div>
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-5">
              <p className="text-sm font-medium text-emerald-700 mb-2 flex items-center gap-2">
                <BarChart2 size={16} /> Total General
              </p>
              <p className="font-serif text-4xl font-bold text-emerald-900">
                {(totalHembras + totalMachos).toFixed(1)}
              </p>
              <p className="font-mono text-xs mt-1 text-emerald-600 uppercase tracking-wider">Litros/toma</p>
            </div>
          </div>
        );
      })()}

      {/* ═══ B. Tabla de Consumo por Animal (Hembras) ═══ */}
      <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h3 className="font-serif text-base text-foreground">Consumo por Animal — Hembras</h3>
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {ingresados.filter(t => t.sexo === "H" && (t.etapaActual === "JAULAS" || t.etapaActual === "TRANSICION")).length} en lactancia
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted border-b border-border">
                {["Identificación", "Sem. Actual", "Sem. Ajust.", "Lts/Toma", "Atraso"].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(() => {
                const hembras = ingresados.filter(t =>
                  t.sexo === "H"
                  && (t.etapaActual === "JAULAS" || t.etapaActual === "TRANSICION")
                );
                if (hembras.length === 0) return (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    No hay hembras en etapa de lactancia (JAULAS o TRANSICIÓN).
                  </td></tr>
                );
                return hembras.map(t => {
                  const semActual = t.fechaIngresoGuachera ? getSemanaActual(t.fechaIngresoGuachera) : 1;
                  const semAjust = t.fechaIngresoGuachera ? getSemanaAjustada(t.fechaIngresoGuachera, atrasados[t.id] || 0) : 1;
                  const c = CONSUMO_HEMBRAS[semAjust] || CONSUMO_HEMBRAS[8];
                  return (
                    <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground text-sm">{t.caravana || t.id}</p>
                        {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">{t.botonIdentificatorio}</p>}
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground">{semActual}</td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground">{semAjust}</td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground">{c.porToma}</td>
                      <td className="px-4 py-3">
                        <select
                          value={atrasados[t.id] || 0}
                          onChange={e => setAtrasados(prev => ({ ...prev, [t.id]: parseInt(e.target.value) }))}
                          className="px-2 py-1.5 bg-card border border-border rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                        >
                          {[0, 1, 2, 3].map(w => (
                            <option key={w} value={w}>{w === 0 ? "Sin atraso" : `${w} sem`}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══ C. Tabla de Consumo por Corral (Machos) ═══ */}
      <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h3 className="font-serif text-base text-foreground">Consumo por Corral — Machos</h3>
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
                {["Corral", "Cant. Machos", "Semana", "Lts/Toma/Corral"].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(() => {
                const machos = ingresados.filter(t =>
                  t.sexo === "M" && t.etapaActual === "CORRAL" && t.fechaIngresoGuachera
                );
                if (machos.length === 0) return (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-muted-foreground text-sm">
                  </td></tr>
                );
                const avgSem = Math.round(
                  machos.reduce((s, t) => s + getSemanaActual(t.fechaIngresoGuachera!), 0) / machos.length
                );
                const c = CONSUMO_MACHOS[avgSem] || CONSUMO_MACHOS[9];
                const corralCount = corralesTernerosPorGrupo > 0
                  ? Math.ceil(machos.length / corralesTernerosPorGrupo)
                  : 0;
                return Array.from({ length: corralCount }, (_, i) => {
                  const start = i * corralesTernerosPorGrupo;
                  const end = Math.min(start + corralesTernerosPorGrupo, machos.length);
                  return (
                    <tr key={i} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground text-sm">Corral {i + 1}</td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground">{end - start}</td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground">{avgSem}</td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground">{c.porToma}</td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══ C1. Consumo Recibidor (Machos) ═══ */}
      {(() => {
        const machosEnRecibidor = ingresados.filter(t =>
          t.sexo === "M" && t.etapaActual === "RECIBIDOR" && t.fechaIngresoGuachera
        );
        return (
          <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-serif text-base text-foreground">Consumo Recibidor — Machos</h3>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                {machosEnRecibidor.length} en RECIBIDOR
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {["Identificación", "Caravana"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                    ))}
                    <th className="text-right px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest">Lts/Toma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {machosEnRecibidor.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-12 text-center text-muted-foreground text-sm">
                      No hay machos en etapa RECIBIDOR.
                    </td></tr>
                  ) : machosEnRecibidor.map(t => (
                    <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground text-sm">{t.caravana || t.id}</p>
                        {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">{t.botonIdentificatorio}</p>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {t.vacaMadre}
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-foreground text-right font-bold">2</td>
                    </tr>
                  ))}
                  <tr className="bg-amber-50/50 font-semibold">
                    <td colSpan={2} className="px-4 py-3 text-sm text-amber-800 text-right">Total Recibidor</td>
                    <td className="px-4 py-3 font-mono text-sm text-amber-800 text-right">{(machosEnRecibidor.length * 2).toFixed(1)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* ═══ D. Registro Diario de Leche ═══ */}
      {(() => {
        const today = new Date().toISOString().slice(0, 10);
        const todayRecord = registrosLeche.find(r => r.fecha === today);
        const isMananaSaved = !!todayRecord?.manana;
        const isTardeSaved = !!todayRecord?.tarde;

        const periodFields = (period: "manana" | "tarde") => {
          const isSaved = period === "manana" ? isMananaSaved : isTardeSaved;
          const temp = isSaved
            ? (period === "manana" ? todayRecord!.manana!.temperatura : todayRecord!.tarde!.temperatura)
            : (period === "manana" ? litrosMananaTemp : litrosTardeTemp);
          const hora = isSaved
            ? (period === "manana" ? todayRecord!.manana!.hora : todayRecord!.tarde!.hora)
            : (period === "manana" ? litrosMananaHora : litrosTardeHora);
          const brix = isSaved
            ? (period === "manana" ? todayRecord!.manana!.brix : todayRecord!.tarde!.brix)
            : (period === "manana" ? litrosMananaBrix : litrosTardeBrix);
          const setTemp = period === "manana" ? setLitrosMananaTemp : setLitrosTardeTemp;
          const setHora = period === "manana" ? setLitrosMananaHora : setLitrosTardeHora;
          const setBrix = period === "manana" ? setLitrosMananaBrix : setLitrosTardeBrix;
          const labelColor = period === "manana" ? "text-amber-600" : "text-blue-600";
          const labelText = period === "manana" ? "Toma Mañana" : "Toma Tarde";

          return { isSaved, temp, hora, brix, setTemp, setHora, setBrix, labelColor, labelText };
        };

        const savePeriod = (period: "manana" | "tarde") => {
          const { temp, hora, brix } = periodFields(period);
          setRegistrosLeche(prev => {
            const existing = prev.findIndex(r => r.fecha === today);
            const entry = { temperatura: temp, hora, brix };
            if (existing >= 0) {
              const next = [...prev];
              next[existing] = { ...next[existing], [period]: entry };
              return next;
            }
            return [...prev, { fecha: today, [period]: entry }];
          });
        };

        const clearPeriod = (period: "manana" | "tarde") => {
          const { temp, hora, brix, setTemp, setHora, setBrix } = periodFields(period);
          setTemp(temp);
          setHora(hora);
          setBrix(brix);
          setRegistrosLeche(prev => {
            const existing = prev.findIndex(r => r.fecha === today);
            if (existing < 0) return prev;
            const next = [...prev];
            const updated = { ...next[existing] };
            delete updated[period];
            if (!updated.manana && !updated.tarde) return prev.filter(r => r.fecha !== today);
            next[existing] = updated;
            return next;
          });
        };

        return (
          <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="font-serif text-base text-foreground">Registro Diario de Leche</h3>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                  {new Date().toLocaleDateString("es-AR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isMananaSaved && (
                  <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">
                    <CheckCircle size={10} /> Mañana
                  </span>
                )}
                {isTardeSaved && (
                  <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                    <CheckCircle size={10} /> Tarde
                  </span>
                )}
              </div>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 gap-8">
                {(["manana", "tarde"] as const).map(period => {
                  const { isSaved, temp, hora, brix, setTemp, setHora, setBrix, labelColor, labelText } = periodFields(period);
                  return (
                    <div key={period}>
                      <div className="flex items-center justify-between mb-3">
                        <p className={`font-mono text-xs uppercase tracking-widest ${labelColor} flex items-center gap-1.5`}>
                          <Clock size={13} /> {labelText}
                        </p>
                        {isSaved && (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-600 font-semibold uppercase tracking-wider">
                            <CheckCircle size={10} /> Guardado
                          </span>
                        )}
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">Temperatura (°C)</label>
                          <input
                            type="text"
                            value={temp}
                            onChange={e => !isSaved && setTemp(e.target.value)}
                            readOnly={isSaved}
                            placeholder="38.5"
                            className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 read-only:opacity-60 read-only:cursor-default"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">Hora</label>
                          <input
                            type="time"
                            value={hora}
                            onChange={e => !isSaved && setHora(e.target.value)}
                            readOnly={isSaved}
                            className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 read-only:opacity-60 read-only:cursor-default"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">Grados Brix (°Bx)</label>
                          <input
                            type="text"
                            value={brix}
                            onChange={e => !isSaved && setBrix(e.target.value)}
                            readOnly={isSaved}
                            placeholder="22.5"
                            className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 read-only:opacity-60 read-only:cursor-default"
                          />
                        </div>
                      </div>
                      <div className="mt-3">
                        {!isSaved ? (
                          <button
                            onClick={() => savePeriod(period)}
                            disabled={!temp || !hora || !brix}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Droplets size={14} /> Guardar {period === "manana" ? "Mañana" : "Tarde"}
                          </button>
                        ) : (
                          <button
                            onClick={() => clearPeriod(period)}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-card border border-border text-muted-foreground rounded-xl text-sm font-medium hover:text-foreground hover:bg-muted transition-all"
                          >
                            Editar {period === "manana" ? "Mañana" : "Tarde"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
