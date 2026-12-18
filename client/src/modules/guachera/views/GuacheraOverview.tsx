import { RefreshCw, Droplets, Download } from "lucide-react";
import type { Ternero } from "../../../types";
import { getSemanaActual } from "../../../utils/stages";
import { CONSUMO_HEMBRAS, CONSUMO_MACHOS } from "../../../utils/consumption";
import { StageBadge } from "../../../components/ui/display";
import GuacheraTransferQueue from "./GuacheraTransferQueue";
import { UseTransferQueueReturn } from "../hooks/useTransferQueue";
import { cn } from "../../../app/components/ui/utils";
import {
  DailyTreatmentsCard,
  DailyTreatmentsSummary,
} from "../components/DailyTreatmentsCard";

interface GuacheraOverviewProps {
  ingresados: Ternero[];
  jaulasOcupadas: number;
  jaulasCapacidad: number;
  corralesOcupados: number;
  corralesCapacidad: number;
  corralesTernerosPorGrupo: number;
  guacheraOverviewView: "etapa" | "semana";
  setGuacheraOverviewView: (v: "etapa" | "semana") => void;
  setGuacheraView: (
    v: "panel" | "tratamientos-hoy" | "litros" | "exportar",
  ) => void;
  transferQueue: UseTransferQueueReturn;
  currentUser: { email: string; nombre: string } | null;
  onOpenClinica?: () => void;
  treatmentsSummary?: DailyTreatmentsSummary;
}

type Tone = "ok" | "warn" | "danger";
type Etapa = React.ComponentProps<typeof StageBadge>["etapa"];

const TONE_TEXT: Record<Tone, string> = {
  ok: "text-emerald-700",
  warn: "text-amber-700",
  danger: "text-red-700",
};

const toneByPct = (pct: number): Tone =>
  pct >= 1 ? "danger" : pct >= 0.8 ? "warn" : "ok";

function StageCard({
  etapa,
  count,
  info,
  tone,
}: {
  etapa: Etapa;
  count: number;
  info?: string;
  tone: Tone;
}) {
  const empty = count === 0;
  return (
    <div
      className={cn(
        "grid items-center gap-x-3 rounded-2xl border px-4",
        "md:grid-cols-[1fr_auto] md:gap-y-2.5 md:rounded-xl md:py-3.5",
        empty
          ? // celular, vacía: una sola fila [badge | info | número]
            "min-h-[52px] grid-cols-[auto_1fr_auto] border-border/60 bg-muted/60 py-2"
          : // celular, con animales: [badge / info] a la izquierda, número a la derecha
            "grid-cols-[1fr_auto] gap-y-1.5 border-border bg-card py-3",
      )}
    >
      <div className="col-start-1 row-start-1 justify-self-start">
        <StageBadge etapa={etapa} />
      </div>

      {info && (
        <p
          className={cn(
            "min-w-0 font-mono text-sm leading-tight md:col-span-2 md:col-start-1 md:row-start-2 md:text-xs",
            empty
              ? "col-start-2 row-start-1 text-muted-foreground"
              : cn("col-start-1 row-start-2", TONE_TEXT[tone]),
          )}
        >
          {info}
        </p>
      )}

      <span
        className={cn(
          "font-mono font-extrabold leading-none tabular-nums",
          empty
            ? "col-start-3 row-start-1 text-xl text-muted-foreground"
            : "col-start-2 row-span-2 row-start-1 text-3xl text-foreground",
          "md:col-start-2 md:row-span-1 md:row-start-1 md:text-3xl",
        )}
      >
        {count}
      </span>
    </div>
  );
}

function StageGroup({
  label,
  total,
  children,
}: {
  label: string;
  total: number;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between py-4">
        <span className="font-mono text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#1f5d42] px-2 font-mono text-xs font-bold tabular-nums text-white md:hidden">
          {total}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-3 md:gap-4">
        {children}
      </div>
    </div>
  );
}

// --- textos y colores (misma lógica que tenías) ---
function infoHembra(
  stage: "JAULAS" | "TRANSICION" | "DESLECHADA",
  n: number,
  capacity: number | null,
): { info: string; tone: Tone } {
  if (stage === "JAULAS" && capacity) {
    const pct = n / capacity;
    const libres = capacity - n;
    return {
      tone: toneByPct(pct),
      info: `${pct >= 1 ? "Sin espacios libres" : `${libres} libre${libres !== 1 ? "s" : ""}`} · ${n}/${capacity}`,
    };
  }
  if (stage === "DESLECHADA")
    return { tone: "ok", info: n > 0 ? "Listas para salir" : "Sin animales" };
  return { tone: "warn", info: n > 0 ? "Próximo cambio" : "Sin animales" };
}

function infoMacho(
  stage: "RECIBIDOR" | "CORRAL" | "DESLECHADO",
  n: number,
  corralCount: number,
  capacity: number | null,
  porGrupo: number,
): { info?: string; tone: Tone } {
  if (stage === "CORRAL")
    return capacity
      ? {
          tone: toneByPct(corralCount / capacity),
          info: `${corralCount}/${capacity} disp`,
        }
      : { tone: "ok" };
  if (stage === "RECIBIDOR")
    return { tone: "ok", info: n > 0 ? "En crecimiento" : "Sin animales" };
  return { tone: "ok", info: n > 0 ? "Listos para salir" : "Sin animales" };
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
  setGuacheraView,
  transferQueue,
  currentUser,
  onOpenClinica,
  treatmentsSummary,
}: GuacheraOverviewProps) {
  return (
    <div className="max-w-5xl mx-auto pb-[calc(var(--vet-bottom-nav-height,60px)+env(safe-area-inset-bottom,0px)+16px)] lg:pb-0">
      {/* Header */}
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7a7363]">
            Campo &ldquo;La Mascota&rdquo; · Vie 18 dic
          </p>
          <h2 className="mt-1 font-serif text-[32px] font-bold leading-tight text-foreground">
            Vista general de la guachera
          </h2>
        </div>

        <button
          type="button"
          aria-label="Actualizar"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#dfd8c7] bg-[#fbf8f1] px-4 py-2 text-sm font-medium text-[#1e1b15] hover:bg-[#f2ede0]"
        >
          <RefreshCw size={14} />
          <span>Refrescar</span>
        </button>
      </div>

      {/* Fila superior: Hero Tratamientos + Jaulas + Corrales */}
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-stretch">
              <DailyTreatmentsCard
                summary={
                  treatmentsSummary ?? {
                    pendingCount: 0,
                    overdueCount: 0,
                    appliedCount: 0,
                    totalCount: 0,
                    nextTime: null,
                    animalsCount: 0,
                    applicationsCount: 0,
                  }
                }
                onOpenClinica={() => onOpenClinica?.()}
                className="mb-0 flex h-full flex-col justify-between"
              />

              {(
                [
                  {
                    label: "Jaulas",
                    ocupados: jaulasOcupadas,
                    capacidad: jaulasCapacidad,
                  },
                  {
                    label: "Corrales",
                    ocupados: corralesOcupados,
                    capacidad: corralesCapacidad,
                  },
                ] as const
              ).map(({ label, ocupados, capacidad }) => {
                const pct = capacidad > 0 ? ocupados / capacidad : 0;
                const widthPct = Math.min(100, Math.max(0, pct * 100));
                const tone =
                  pct >= 1
                    ? {
                        card: "border-red-300 bg-red-50 text-red-900",
                        barTrack: "bg-red-200/80",
                        barFill: "bg-red-700",
                      }
                    : pct >= 0.8
                      ? {
                          card: "border-amber-300 bg-amber-50 text-amber-900",
                          barTrack: "bg-amber-200/80",
                          barFill: "bg-amber-700",
                        }
                      : {
                          card: "border-[#5eead4] bg-[#ecfdf5] text-[#0f5139]",
                          barTrack: "bg-[#c6f0df]",
                          barFill: "bg-[#0f5c43]",
                        };
                const libres = Math.max(0, capacidad - ocupados);
                return (
                  <div
                    key={label}
                    className={`${tone.card} flex min-w-0 flex-col justify-between rounded-2xl border-[1.5px] p-4 shadow-[0_1px_2px_rgba(15,92,67,0.06)]`}
                  >
                    <p className="mb-2.5 text-sm font-semibold tracking-tight">
                      {label}
                    </p>

                    <p className="flex items-baseline gap-1 font-serif font-bold leading-none tabular-nums">
                      <span className="text-3xl sm:text-4xl">{ocupados}</span>
                      <span className="text-xl font-light opacity-75">/</span>
                      <span className="text-xl sm:text-[26px] font-semibold">
                        {capacidad}
                      </span>
                    </p>

                    <div>
                      <div
                        className={`${tone.barTrack} mt-3.5 h-1.5 w-full overflow-hidden rounded-full`}
                        role="progressbar"
                        aria-valuenow={ocupados}
                        aria-valuemin={0}
                        aria-valuemax={capacidad}
                      >
                        <div
                          className={`${tone.barFill} h-full rounded-full transition-[width] duration-300`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>

                      <p className="mt-2.5 truncate font-mono text-[11px] font-bold uppercase tracking-wider opacity-90">
                        {libres > 0
                          ? `${libres} libre${libres !== 1 ? "s" : ""}`
                          : "Sin espacios libres"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>


      {/* INGRESOS PROXIMOS */}
      <div className="w-full mb-6 space-y-2">
        <GuacheraTransferQueue
          queue={transferQueue}
          currentUser={currentUser}
        />
      </div>

      {/* ── VIEW SELECTOR ── */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-[26px] font-bold text-foreground">
            Distribución
          </h3>

          <div
            role="tablist"
            className="inline-grid grid-cols-2 rounded-xl border border-border bg-[#e6e0cf] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={guacheraOverviewView === "etapa"}
              onClick={() => setGuacheraOverviewView("etapa")}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-semibold transition-all",
                guacheraOverviewView === "etapa"
                  ? "bg-[#243d1b] text-[#f7f4ec] shadow-sm"
                  : "text-[#5e584a] hover:text-foreground",
              )}
            >
              Por etapa
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={guacheraOverviewView === "semana"}
              onClick={() => setGuacheraOverviewView("semana")}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-semibold transition-all",
                guacheraOverviewView === "semana"
                  ? "bg-[#243d1b] text-[#f7f4ec] shadow-sm"
                  : "text-[#5e584a] hover:text-foreground",
              )}
            >
              Por semana
            </button>
          </div>
        </div>
      </div>

      {guacheraOverviewView === "etapa" ? (
        /* ── VISTA POR ETAPA ── */
        <>
          {/* HEMBRAS summary */}
          {(() => {
            const hembras = ingresados.filter((t) => t.sexo === "H");
            return (
              <StageGroup
                label={`Hembras (${ingresados.filter((t) => t.sexo === "H").length} animales)`}
                total={ingresados.filter((t) => t.sexo === "H").length}
              >
                {(["JAULAS", "TRANSICION", "DESLECHADA"] as const).map(
                  (stage) => {
                    const n = ingresados.filter(
                      (t) => t.sexo === "H" && t.etapaActual === stage,
                    ).length;
                    const { info, tone } = infoHembra(
                      stage,
                      n,
                      stage === "JAULAS" ? jaulasCapacidad : null,
                    );
                    return (
                      <StageCard
                        key={stage}
                        etapa={stage}
                        count={n}
                        info={info}
                        tone={tone}
                      />
                    );
                  },
                )}
              </StageGroup>
            );
          })()}

          {/* MACHOS summary */}
          {(() => {
            const machos = ingresados.filter((t) => t.sexo === "M");
            return (
              <StageGroup
                label={`Machos (${ingresados.filter((t) => t.sexo === "M").length} animales)`}
                total={ingresados.filter((t) => t.sexo === "M").length}
              >
                {(["RECIBIDOR", "CORRAL", "DESLECHADO"] as const).map(
                  (stage) => {
                    const n = ingresados.filter(
                      (t) => t.sexo === "M" && t.etapaActual === stage,
                    ).length;
                    const corralCount =
                      corralesTernerosPorGrupo > 0
                        ? Math.ceil(n / corralesTernerosPorGrupo)
                        : 0;
                    const { info, tone } = infoMacho(
                      stage,
                      n,
                      corralCount,
                      stage === "CORRAL" ? corralesCapacidad : null,
                      corralesTernerosPorGrupo,
                    );
                    return (
                      <StageCard
                        key={stage}
                        etapa={stage}
                        count={n}
                        info={info}
                        tone={tone}
                      />
                    );
                  },
                )}
              </StageGroup>
            );
          })()}
        </>
      ) : (
        /* ── VISTA POR SEMANA ── */
        <>
          {/* Current week info */}
          {(() => {
            const now = new Date();
            const dayOfWeek = now.getDay();
            const tuesdayOffset =
              dayOfWeek <= 2
                ? dayOfWeek === 0
                  ? 5
                  : dayOfWeek - 2
                : dayOfWeek - 9;
            const thisTuesday = new Date(now);
            thisTuesday.setDate(now.getDate() - tuesdayOffset);
            const nextTuesday = new Date(thisTuesday);
            nextTuesday.setDate(thisTuesday.getDate() + 7);
            const enLeche = ingresados.filter((t) =>
              ["JAULAS", "TRANSICION", "CORRAL"].includes(t.etapaActual || ""),
            ).length;
            return (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-800">
                      Semana de Consumo
                    </p>
                    <p className="font-serif text-lg font-bold text-blue-900 mt-0.5">
                      {thisTuesday.toLocaleDateString("es-AR", {
                        day: "2-digit",
                        month: "long",
                      })}{" "}
                      —{" "}
                      {nextTuesday.toLocaleDateString("es-AR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-blue-600 uppercase tracking-wider">
                      {enLeche} animales en lactancia
                    </p>
                    <p className="font-mono text-xs text-blue-500 mt-0.5">
                      Próximo cambio:{" "}
                      {nextTuesday.toLocaleDateString("es-AR", {
                        weekday: "long",
                        day: "2-digit",
                        month: "long",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* HEMBRAS week table */}
          <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-serif text-base text-foreground">
                Hembras — Consumo por Semana
              </h3>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                {
                  ingresados.filter(
                    (t) =>
                      t.sexo === "H" &&
                      (t.etapaActual === "JAULAS" ||
                        t.etapaActual === "TRANSICION"),
                  ).length
                }{" "}
                en lactancia
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {[
                      "Semana",
                      "Animales",
                      "Lts/toma",
                      "Lts/día",
                      "Estado",
                    ].map((h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
                    const animals = ingresados.filter(
                      (t) =>
                        t.sexo === "H" &&
                        (t.etapaActual === "JAULAS" ||
                          t.etapaActual === "TRANSICION") &&
                        t.fechaIngresoGuachera &&
                        getSemanaActual(t.fechaIngresoGuachera) === sem,
                    );
                    const c = CONSUMO_HEMBRAS[sem] || CONSUMO_HEMBRAS[8];
                    const animalCount = animals.length;
                    const totalLtsDia = animalCount * c.porDia;
                    let estado = "Vacío";
                    let estadoCls = "text-gray-400";
                    if (animalCount > 0) {
                      estado = "OK";
                      estadoCls = "text-emerald-600";
                      if (sem >= 6) {
                        estado = "Próximo";
                        estadoCls = "text-amber-600";
                      }
                    }
                    return (
                      <tr
                        key={sem}
                        className={`hover:bg-muted/50 transition-colors ${animalCount === 0 ? "opacity-40" : ""}`}
                      >
                        <td className="px-4 py-3 font-mono text-sm font-semibold text-foreground">
                          S{sem}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">
                          {animalCount}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">
                          {c.porToma.toFixed(1)}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">
                          {totalLtsDia.toFixed(1)}
                        </td>
                        <td
                          className={`px-4 py-3 font-mono text-xs font-semibold ${estadoCls}`}
                        >
                          {estado}
                        </td>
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
              <h3 className="font-serif text-base text-foreground">
                Machos — Consumo por Semana
              </h3>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                {(() => {
                  const mc = ingresados.filter(
                    (t) => t.sexo === "M" && t.etapaActual === "CORRAL",
                  );
                  const cols =
                    corralesTernerosPorGrupo > 0
                      ? Math.ceil(mc.length / corralesTernerosPorGrupo)
                      : 0;
                  return `${mc.length} en corral · ${cols} corrales`;
                })()}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {[
                      "Semana",
                      "Corrales",
                      "Lts/corral",
                      "Lts/día",
                      "Estado",
                    ].map((h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((sem) => {
                    const animals = ingresados.filter(
                      (t) =>
                        t.sexo === "M" &&
                        t.etapaActual === "CORRAL" &&
                        t.fechaIngresoGuachera &&
                        getSemanaActual(t.fechaIngresoGuachera) === sem,
                    );
                    const c = CONSUMO_MACHOS[sem] || CONSUMO_MACHOS[9];
                    const animalCount = animals.length;
                    const corralCount =
                      corralesTernerosPorGrupo > 0
                        ? Math.ceil(animalCount / corralesTernerosPorGrupo)
                        : 0;
                    const totalLtsDia = corralCount * c.porDia;
                    let estado = "Vacío";
                    let estadoCls = "text-gray-400";
                    if (animalCount > 0) {
                      estado = "OK";
                      estadoCls = "text-emerald-600";
                      if (sem >= 7) {
                        estado = "Próximo";
                        estadoCls = "text-amber-600";
                      }
                    }
                    return (
                      <tr
                        key={sem}
                        className={`hover:bg-muted/50 transition-colors ${animalCount === 0 ? "opacity-40" : ""}`}
                      >
                        <td className="px-4 py-3 font-mono text-sm font-semibold text-foreground">
                          S{sem}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">
                          {corralCount}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">
                          {c.porToma.toFixed(1)}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm text-foreground">
                          {totalLtsDia.toFixed(1)}
                        </td>
                        <td
                          className={`px-4 py-3 font-mono text-xs font-semibold ${estadoCls}`}
                        >
                          {estado}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Total Leche Necesaria */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-5">
            <h3 className="font-serif text-base text-foreground mb-3">
              Total Leche Necesaria (Mañana + Tarde)
            </h3>
            {(() => {
              const hembrasEnLeche = ingresados.filter(
                (t) =>
                  t.sexo === "H" &&
                  (t.etapaActual === "JAULAS" ||
                    t.etapaActual === "TRANSICION") &&
                  t.fechaIngresoGuachera,
              );
              const machosEnCorral = ingresados.filter(
                (t) =>
                  t.sexo === "M" &&
                  t.etapaActual === "CORRAL" &&
                  t.fechaIngresoGuachera,
              );
              const totalHembrasDia = hembrasEnLeche.reduce((sum, t) => {
                const sem = getSemanaActual(t.fechaIngresoGuachera!);
                return (
                  sum + (CONSUMO_HEMBRAS[sem] || CONSUMO_HEMBRAS[8]).porDia
                );
              }, 0);
              let totalMachosDia = 0;
              if (machosEnCorral.length > 0) {
                const avgSem = Math.round(
                  machosEnCorral.reduce(
                    (s, t) => s + getSemanaActual(t.fechaIngresoGuachera!),
                    0,
                  ) / machosEnCorral.length,
                );
                const c = CONSUMO_MACHOS[avgSem] || CONSUMO_MACHOS[9];
                const corralCount =
                  corralesTernerosPorGrupo > 0
                    ? Math.ceil(
                        machosEnCorral.length / corralesTernerosPorGrupo,
                      )
                    : 0;
                totalMachosDia = corralCount * c.porDia;
              }
              const total = totalHembrasDia + totalMachosDia;
              const mediaToma = total / 2;
              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-amber-700">
                        Hembras
                      </p>
                      <p className="font-serif text-3xl font-bold text-amber-900">
                        {totalHembrasDia.toFixed(1)}{" "}
                        <span className="font-mono text-sm font-normal text-amber-700">
                          L/día
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-amber-700">
                        Machos
                      </p>
                      <p className="font-serif text-3xl font-bold text-amber-900">
                        {totalMachosDia.toFixed(1)}{" "}
                        <span className="font-mono text-sm font-normal text-amber-700">
                          L/día
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-amber-700">
                        Total
                      </p>
                      <p className="font-serif text-3xl font-bold text-amber-900">
                        {total.toFixed(1)}{" "}
                        <span className="font-mono text-sm font-normal text-amber-700">
                          L/día
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-amber-200 flex items-center gap-6">
                    <p className="font-mono text-sm text-amber-800">
                      Mañana:{" "}
                      <span className="font-bold">
                        {mediaToma.toFixed(1)} L
                      </span>
                    </p>
                    <p className="font-mono text-sm text-amber-800">
                      Tarde:{" "}
                      <span className="font-bold">
                        {mediaToma.toFixed(1)} L
                      </span>
                    </p>
                  </div>
                </>
              );
            })()}
          </div>
        </>
      )}
    </div>
  );
}
