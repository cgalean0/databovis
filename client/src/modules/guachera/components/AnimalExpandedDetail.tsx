import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LogOut,
  Pencil,
  Pill,
  Plus,
  Scale,
  Stethoscope,
  Syringe,
  Droplet,
} from "lucide-react";
import ImmunityCard from "./ImmunityCard";
import type { ImmunityRecord } from "../adapters/immunityApi";
import { ADD_EVENT_OPTIONS, type AddEventKind } from "../domain/addEvents";
import type { EtapaGuachera, Ternero } from "../../../types";
import type {
  AnimalLocalEdits,
  ClinicalAnimalData,
  EvaluacionRecord,
  EventoClinico,
  EventoTipo,
  PesajeRecord,
  TratamientoRecord,
  VacunaRecord,
} from "../../../app/data/clinicalTypes";
import { StageBadge, StatusPill } from "../../../components/ui/display";
import { diasEnGuachera } from "../../../utils/dates";
import { animalNumber, formatAnimalId, isBackendId } from "../../../utils/ids";
import {
  getSemanaActual,
  STAGE_META,
  STAGE_ORDER,
} from "../../../utils/stages";
import type { ExitReadiness } from "../hooks/useGuacheraState";
import type { ClinicalEditTarget } from "./ClinicalEventModal";

const ADD_EVENT_ICON: Record<AddEventKind, typeof Pill> = {
  tratamiento: Pill,
  pesaje: Scale,
  evaluacion: Stethoscope,
  atraso: Clock,
  inmunidad: Droplet,
};

interface AnimalExpandedDetailProps {
  ternero: Ternero;
  data: ClinicalAnimalData;
  userNombre: string;
  readiness?: ExitReadiness | null;
  readinessLoading: boolean;
  exitingId: string | null;
  onOpenExit: (t: Ternero) => void;
  onRequestDeath: (t: Ternero) => void;
  onSaveAnimalEdits: (terneroId: string, edits: AnimalLocalEdits) => void;
  onOpenCreateEvent: (tipo: AddEventKind) => void;
  onOpenEditEvent: (target: ClinicalEditTarget) => void;
  onQuickEval: () => void;
  /** Feature 027: the calf's serum Brix record, if any. */
  immunity?: ImmunityRecord;
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function diasEntre(a: string, b: string): number {
  return Math.round(
    (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000,
  );
}

// Date-only strings (YYYY-MM-DD) parse as UTC midnight in JS; treat them as local midnight
// so legacy records sort and group consistently with timestamped ones.
function eventTime(fecha: string): number {
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ? new Date(`${fecha}T00:00:00`).getTime()
    : new Date(fecha).getTime();
}

function calcGdp(pesajes: PesajeRecord[]): string {
  if (pesajes.length < 2) return "—";
  const sorted = [...pesajes].sort(
    (a, b) => new Date(a.fecha).getTime() - new Date(b).getTime(),
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const days = diasEntre(first.fecha, last.fecha);
  if (days < 1) return "—";
  return `${((last.peso - first.peso) / days).toFixed(0)} g/d`;
}

export function getHealthBadge(evaluaciones: EvaluacionRecord[]) {
  const latest =
    evaluaciones.length > 0
      ? evaluaciones.reduce((a, b) =>
          new Date(a.fecha) > new Date(b.fecha) ? a : b,
        )
      : null;
  const estado = latest?.estadoGeneral ?? "Estable";
  switch (estado) {
    case "Deprimido":
      return {
        label: "Deprimido",
        cls: "bg-amber-50 text-amber-800 border-amber-200",
        dot: "bg-amber-500",
      };
    case "Crítico":
      return {
        label: "Crítico",
        cls: "bg-red-50 text-red-800 border-red-200",
        dot: "bg-red-500",
      };
    default:
      return {
        label: "Estable",
        cls: "bg-emerald-50 text-emerald-800 border-emerald-200",
        dot: "bg-emerald-500",
      };
  }
}

export function getLatestPeso(pesajes: PesajeRecord[]): number | null {
  if (pesajes.length === 0) return null;
  return pesajes.reduce((a, b) =>
    new Date(a.fecha) > new Date(b.fecha) ? a : b,
  ).peso;
}

function buildTimeline(
  animal: ClinicalAnimalData,
  ternero: Ternero,
  userNombre: string,
): EventoClinico[] {
  const events: EventoClinico[] = [];

  if (ternero.fechaIngresoGuachera) {
    const pesoIngreso = animal.pesajes[0]?.peso ?? ternero.peso;
    events.push({
      id: `ing-${ternero.id}`,
      terneroId: ternero.id,
      tipo: "ingreso",
      fecha: ternero.fechaIngresoGuachera,
      titulo: "Ingreso a Guachera",
      descripcion: `Peso: ${pesoIngreso || "—"} kg · Estado: ${ternero.estadoGeneral}`,
    });
  }

  for (const t of animal.tratamientos) {
    events.push({
      id: `trat-${t.id}`,
      terneroId: t.terneroId,
      tipo: "tratamiento",
      fecha: t.fechaInicio,
      titulo: t.medicamentos?.length
        ? `${t.patologia ?? "Protocolo"} — ${
            t.medicamentos.length === 1
              ? t.medicamentos[0].medicamento
              : `${t.medicamentos.length} fármacos`
          }`
        : t.patologia
          ? `${t.patologia} — ${t.medicamento}`
          : `Tratamiento: ${t.medicamento}`,
      descripcion:
        (t.medicamentos?.length
          ? t.medicamentos
              .map((m) => `${m.medicamento} (${m.dosis} · ${m.via} · ${m.frecuencia})`)
              .join(" | ")
          : `${t.dosis} · ${t.via} · ${t.frecuencia}`) +
        ` · ${t.motivo}` +
        (t.resultado ? ` — ${t.resultado}` : " · En curso"),
    });
  }

  for (const v of animal.vacunas) {
    events.push({
      id: `vac-${v.id}`,
      terneroId: v.terneroId,
      tipo: "vacuna",
      fecha: v.fecha,
      titulo: v.titulo ?? `Vacuna: ${v.nombre}`,
      descripcion: v.titulo
        ? `Aplicado por ${v.responsable}`
        : `Lote: ${v.lote ?? "—"}${v.proximaDosis ? ` · Próxima: ${fmtDate(v.proximaDosis)}` : ""}`,
    });
  }

  for (const p of animal.pesajes) {
    events.push({
      id: `pes-${p.id}`,
      terneroId: p.terneroId,
      tipo: "pesaje",
      fecha: p.fecha,
      titulo: `Pesaje: ${p.peso} kg`,
      descripcion: `Registrado por ${p.responsable ?? userNombre}`,
    });
  }

  for (const e of animal.evaluaciones) {
    const temp = e.temperatura ? ` · Temp: ${e.temperatura}°C` : "";
    events.push({
      id: `eval-${e.id}`,
      terneroId: e.terneroId,
      tipo: "evaluacion",
      fecha: e.fecha,
      titulo: `Evaluación: ${e.estadoGeneral}`,
      descripcion:
        `Mucosas: ${e.colorMucosas} · Reflejo: ${e.reflejoSuccion}${temp}` +
        (e.heces ? ` · Heces: ${e.heces}` : "") +
        (e.observaciones ? ` — ${e.observaciones}` : ""),
    });
  }

  events.sort((a, b) => eventTime(b.fecha) - eventTime(a.fecha));
  return events;
}

function groupByPeriod(
  events: EventoClinico[],
): { label: string; events: EventoClinico[] }[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const thisWeek = new Date(today);
  thisWeek.setDate(thisWeek.getDate() - 6);
  const thisMonth = new Date(today);
  thisMonth.setDate(thisMonth.getDate() - 30);

  const buckets: { label: string; events: EventoClinico[] }[] = [
    { label: "Hoy", events: [] },
    { label: "Ayer", events: [] },
    { label: "Esta semana", events: [] },
    { label: "Este mes", events: [] },
    { label: "Anteriores", events: [] },
  ];

  for (const ev of events) {
    const d = new Date(eventTime(ev.fecha));
    if (d >= today) buckets[0].events.push(ev);
    else if (d >= yesterday) buckets[1].events.push(ev);
    else if (d >= thisWeek) buckets[2].events.push(ev);
    else if (d >= thisMonth) buckets[3].events.push(ev);
    else buckets[4].events.push(ev);
  }

  return buckets.filter((b) => b.events.length > 0);
}

function EventIcon({ tipo }: { tipo: EventoTipo }) {
  switch (tipo) {
    case "tratamiento":
      return <Pill size={14} className="text-blue-600" />;
    case "vacuna":
      return <Syringe size={14} className="text-violet-600" />;
    case "pesaje":
      return <Scale size={14} className="text-amber-600" />;
    case "evaluacion":
      return <Stethoscope size={14} className="text-rose-600" />;
    default:
      return <Activity size={14} className="text-emerald-600" />;
  }
}

export default function AnimalExpandedDetail({
  ternero,
  data,
  userNombre,
  exitingId,
  onOpenExit,
  onRequestDeath,
  onSaveAnimalEdits,
  onOpenCreateEvent,
  onOpenEditEvent,
  onQuickEval,
  immunity,
}: AnimalExpandedDetailProps) {
  const [editingAnimal, setEditingAnimal] = useState(false);
  const [caravana, setCaravana] = useState(ternero.caravana ?? "");
  const [botonIdentificatorio, setBotonIdentificatorio] = useState(
    ternero.botonIdentificatorio ?? "",
  );
  const [vacaMadre, setVacaMadre] = useState(ternero.vacaMadre ?? "");
  const [pesoInput, setPesoInput] = useState(
    ternero.peso > 0 ? String(ternero.peso) : "",
  );
  const [etapaActual, setEtapaActual] = useState<string>(
    ternero.etapaActual ?? "",
  );
  const [editFeedback, setEditFeedback] = useState<string | null>(null);

  const [showAddMenu, setShowAddMenu] = useState(false);
  const [quickEvalFeedback, setQuickEvalFeedback] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "tratamientos" | "vacunas" | "pesajes" | "evaluaciones" | "timeline"
  >("tratamientos");

  useEffect(() => {
    if (!quickEvalFeedback) return;
    const timer = window.setTimeout(() => setQuickEvalFeedback(false), 2000);
    return () => window.clearTimeout(timer);
  }, [quickEvalFeedback]);

  const eventos = useMemo(
    () => buildTimeline(data, ternero, userNombre),
    [data, ternero, userNombre],
  );
  const ultimosEventos = eventos.slice(0, 4);
  const latestPeso =
    getLatestPeso(data.pesajes) ?? (ternero.peso > 0 ? ternero.peso : null);
  const health = getHealthBadge(data.evaluaciones);
  const isActive = ternero.estadoPreparto === "INGRESADO";
  const stageOptions = STAGE_ORDER[ternero.sexo] ?? [];

  function openAnimalEdit() {
    setCaravana(ternero.caravana ?? "");
    setBotonIdentificatorio(ternero.botonIdentificatorio ?? "");
    setVacaMadre(ternero.vacaMadre ?? "");
    setPesoInput(ternero.peso > 0 ? String(ternero.peso) : "");
    setEtapaActual(ternero.etapaActual ?? "");
    setEditFeedback(null);
    setEditingAnimal(true);
  }

  function submitAnimalEdit(e: React.FormEvent) {
    e.preventDefault();
    const parsedPeso = pesoInput.trim() ? parseFloat(pesoInput) : undefined;
    const edits: AnimalLocalEdits = {
      caravana: caravana.trim(),
      botonIdentificatorio: botonIdentificatorio.trim(),
      vacaMadre: vacaMadre.trim(),
      peso:
        parsedPeso !== undefined && !Number.isNaN(parsedPeso) && parsedPeso > 0
          ? parsedPeso
          : ternero.peso,
      etapaActual: etapaActual ? (etapaActual as EtapaGuachera) : undefined,
    };
    onSaveAnimalEdits(ternero.id, edits);
    setEditingAnimal(false);
    setEditFeedback(
      `Cambios guardados en almacenamiento local por ${userNombre || "usuario"} (pendiente de sincronización backend).`,
    );
  }

  function handleQuickEvalClick() {
    onQuickEval();
    setQuickEvalFeedback(true);
  }

  return (
    <div className="space-y-4 p-3 sm:p-5 bg-background/80 rounded-xl border border-border">
      {/* ── Resumen principal y acciones ── */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="space-y-3 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-xs text-muted-foreground">
              Caravana
            </span>
            <span className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">
              {animalNumber(ternero)}
            </span>
            <div className="flex gap-2">
              {ternero.etapaActual && (
                <StageBadge etapa={ternero.etapaActual} />
              )}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border ${health.cls}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${health.dot}`} />
                {health.label}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 gap-2.5 text-xs">
            <SummaryField
              label="Botón"
              value={
                ternero.botonIdentificatorio
                  ? formatAnimalId(ternero.botonIdentificatorio)
                  : ""
              }
            />
            <SummaryField
              label="Nro. Madre"
              value={
                ternero.vacaMadre ? formatAnimalId(ternero.vacaMadre) : "—"
              }
              mono
            />
            <SummaryField
              label="Sexo"
              value={ternero.sexo === "M" ? "Macho" : "Hembra"}
            />
            <SummaryField
              label="Ingreso Guachera"
              value={
                ternero.fechaIngresoGuachera
                  ? `${fmtDate(ternero.fechaIngresoGuachera)}`
                  : "—"
              }
            />
            <SummaryField
              label="Peso"
              value={`${latestPeso ? `${latestPeso} kg` : "—"}`}
            />
          </div>
          <div className="mt-3 max-w-md">
            <ImmunityCard
              birthDateTime={ternero.fechaNacimiento}
              colostrumBrix={ternero.brixCalostro}
              record={immunity}
              onRecord={isActive ? () => onOpenCreateEvent("inmunidad") : undefined}
            />
          </div>
        </div>

        {/* Acciones del animal */}
        <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch lg:w-48 flex-shrink-0">
          <button
            type="button"
            onClick={
              editingAnimal ? () => setEditingAnimal(false) : openAnimalEdit
            }
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            <Pencil size={13} />{" "}
            {editingAnimal ? "Cancelar edición" : "Editar datos"}
          </button>

          {isActive && (
            <>
              <div className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={showAddMenu}
                  onClick={() => setShowAddMenu((v) => !v)}
                  className="w-full flex justify-center items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold hover:bg-blue-100 transition-colors"
                >
                  <Plus size={13} /> Agregar Evento
                </button>
                {showAddMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setShowAddMenu(false)}
                    />
                    <div
                      role="menu"
                      className="absolute left-0 mt-1 w-48 rounded-xl border border-border bg-card shadow-lg p-1.5 z-30 space-y-0.5"
                    >
                      {ADD_EVENT_OPTIONS.map(({ kind: key, label }) => [key, label, ADD_EVENT_ICON[key]] as const).map(([key, label, Icon]) => (
                        <button
                          key={key}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowAddMenu(false);
                            onOpenCreateEvent(key);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-muted text-left"
                        >
                          <Icon size={13} /> {label}
                        </button>
                      ))}
                      <div className="my-1 border-t border-border" />
                      <button
                        type="button"
                        role="menuitem"
                        disabled={exitingId !== null}
                        onClick={() => {
                          setShowAddMenu(false);
                          onOpenExit(ternero);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-primary hover:bg-primary/10 text-left disabled:text-muted-foreground disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
                      >
                        <LogOut size={13} />{" "}
                        {exitingId === ternero.id ? "Egresando..." : "Egresar"}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={!isBackendId(ternero.id)}
                        title={
                          !isBackendId(ternero.id)
                            ? "Requiere conexión con la base"
                            : undefined
                        }
                        onClick={() => {
                          setShowAddMenu(false);
                          onRequestDeath(ternero);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-red-700 hover:bg-red-50 text-left disabled:text-muted-foreground disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
                      >
                        <AlertTriangle size={13} /> Registrar muerte
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {editFeedback && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 text-xs flex items-center gap-2">
          <CheckCircle2 size={14} className="flex-shrink-0" />
          <span>{editFeedback}</span>
        </div>
      )}

      {/* ── Formulario inline de edición de datos del animal ── */}
      {editingAnimal && (
        <form
          onSubmit={submitAnimalEdit}
          className="rounded-xl border border-border bg-card p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              Editar datos del animal (estado local)
            </p>
            <span className="font-mono text-[11px] text-muted-foreground">
              Botón: {formatAnimalId(ternero.senasaId)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label
                htmlFor={`edit-caravana-${ternero.id}`}
                className="block text-[11px] text-muted-foreground mb-1"
              >
                Caravana
              </label>
              <input
                id={`edit-caravana-${ternero.id}`}
                value={caravana}
                onChange={(e) => setCaravana(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor={`edit-rfid-${ternero.id}`}
                className="block text-[11px] text-muted-foreground mb-1"
              >
                Botón RFID
              </label>
              <input
                id={`edit-rfid-${ternero.id}`}
                value={botonIdentificatorio}
                onChange={(e) => setBotonIdentificatorio(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor={`edit-madre-${ternero.id}`}
                className="block text-[11px] text-muted-foreground mb-1"
              >
                Vaca Madre
              </label>
              <input
                id={`edit-madre-${ternero.id}`}
                value={vacaMadre}
                onChange={(e) => setVacaMadre(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor={`edit-peso-${ternero.id}`}
                className="block text-[11px] text-muted-foreground mb-1"
              >
                Peso (kg)
              </label>
              <input
                id={`edit-peso-${ternero.id}`}
                type="number"
                step="0.1"
                value={pesoInput}
                onChange={(e) => setPesoInput(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor={`edit-etapa-${ternero.id}`}
                className="block text-[11px] text-muted-foreground mb-1"
              >
                Etapa
              </label>
              <select
                id={`edit-etapa-${ternero.id}`}
                value={etapaActual}
                onChange={(e) => setEtapaActual(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm"
              >
                <option value="">Sin etapa</option>
                {stageOptions.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_META[s]?.label || s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingAnimal(false)}
              className="px-3.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
            >
              Guardar Datos
            </button>
          </div>
        </form>
      )}

      {/* ── Últimos eventos (resumen rápido) ── */}
      <div className="rounded-xl border border-border bg-card p-3.5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Últimos eventos ({eventos.length})
          </p>
        </div>

        {ultimosEventos.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            Aún no hay eventos registrados para este animal.
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {ultimosEventos.map((ev) => (
              <li
                key={ev.id}
                className="py-2 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span className="mt-0.5 flex-shrink-0">
                    <EventIcon tipo={ev.tipo} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {ev.titulo}
                    </p>
                    <p className="text-xs text-muted-foreground break-words">
                      {ev.descripcion}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground flex-shrink-0">
                  {fmtDateTime(ev.fecha)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Detalle clínico completo por categorías y línea de tiempo ── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex overflow-x-auto border-b border-border bg-muted/40">
          {(
            [
              {
                id: "tratamientos",
                label: "Tratamientos",
                count: data.tratamientos.length,
                icon: Pill,
              },
              {
                id: "vacunas",
                label: "Vacunas",
                count: data.vacunas.length,
                icon: Syringe,
              },
              {
                id: "pesajes",
                label: "Pesajes",
                count: data.pesajes.length,
                icon: Scale,
              },
              {
                id: "evaluaciones",
                label: "Evaluaciones",
                count: data.evaluaciones.length,
                icon: Stethoscope,
              },
              {
                id: "timeline",
                label: "Línea de Tiempo",
                count: eventos.length,
                icon: Calendar,
              },
            ] as const
          ).map(({ id, label, count, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === id
                  ? "bg-card text-foreground border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon size={13} />
              <span>{label}</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                ({count})
              </span>
            </button>
          ))}
        </div>

        <div className="p-4">
          {activeTab === "tratamientos" &&
            (data.tratamientos.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                No hay tratamientos registrados.
              </p>
            ) : (
              <div className="space-y-2.5">
                {[...data.tratamientos].reverse().map((t) => (
                  <TratamientoCard
                    key={t.id}
                    t={t}
                    onEdit={() =>
                      onOpenEditEvent({ kind: "tratamiento", record: t })
                    }
                  />
                ))}
              </div>
            ))}

          {activeTab === "vacunas" &&
            (data.vacunas.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                No hay vacunas registradas.
              </p>
            ) : (
              <div className="space-y-2.5">
                {[...data.vacunas].reverse().map((v) => (
                  <VacunaCard
                    key={v.id}
                    v={v}
                    onEdit={() =>
                      onOpenEditEvent({ kind: "vacuna", record: v })
                    }
                  />
                ))}
              </div>
            ))}

          {activeTab === "pesajes" &&
            (data.pesajes.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                No hay pesajes registrados.
              </p>
            ) : (
              <div className="space-y-2">
                {data.pesajes.map((p, i) => {
                  const diff = i > 0 ? p.peso - data.pesajes[i - 1].peso : null;
                  const days =
                    i > 0
                      ? diasEntre(data.pesajes[i - 1].fecha, p.fecha)
                      : null;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-2 px-3 rounded-lg border border-border/60 bg-background"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-mono font-semibold text-foreground">
                          {p.peso} kg
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {fmtDate(p.fecha)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {diff !== null && (
                          <span
                            className={`inline-flex items-center gap-0.5 text-xs font-mono ${diff >= 0 ? "text-emerald-600" : "text-red-600"}`}
                          >
                            {diff >= 0 ? (
                              <ChevronUp size={12} />
                            ) : (
                              <ChevronDown size={12} />
                            )}
                            {Math.abs(diff).toFixed(1)} kg
                            {days && days > 0
                              ? ` (${((diff / days) * 1000).toFixed(0)} g/d)`
                              : ""}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onOpenEditEvent({ kind: "pesaje", record: p })
                          }
                          aria-label={`Editar pesaje ${p.peso} kg`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                        >
                          <Pencil size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

          {activeTab === "evaluaciones" &&
            (data.evaluaciones.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                No hay evaluaciones registradas.
              </p>
            ) : (
              <div className="space-y-2.5">
                {[...data.evaluaciones].reverse().map((ev) => (
                  <EvaluacionCard
                    key={ev.id}
                    ev={ev}
                    onEdit={() =>
                      onOpenEditEvent({ kind: "evaluacion", record: ev })
                    }
                  />
                ))}
              </div>
            ))}

          {activeTab === "timeline" &&
            (eventos.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                Aún no hay eventos registrados.
              </p>
            ) : (
              <div className="space-y-3">
                {groupByPeriod(eventos).map((group) => (
                  <div
                    key={group.label}
                    className="rounded-xl border border-border overflow-hidden"
                  >
                    <div className="bg-muted/60 px-3.5 py-2 border-b border-border flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                        {group.label}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {group.events.length}{" "}
                        {group.events.length === 1 ? "evento" : "eventos"}
                      </span>
                    </div>
                    <div className="divide-y divide-border/60">
                      {group.events.map((ev) => (
                        <div
                          key={ev.id}
                          className="px-3.5 py-2.5 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="mt-0.5 flex-shrink-0">
                              <EventIcon tipo={ev.tipo} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">
                                {ev.titulo}
                              </p>
                              <p className="text-xs text-muted-foreground break-words">
                                {ev.descripcion}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground flex-shrink-0">
                            {fmtDateTime(ev.fecha)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

function SummaryField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg bg-card border border-border/70 px-2.5 py-2 min-w-0">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground truncate">
        {label}
      </p>
      <p
        className={`text-xs font-semibold text-foreground mt-0.5 break-words ${mono ? "font-mono" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}

function TratamientoCard({
  t,
  onEdit,
}: {
  t: TratamientoRecord;
  onEdit: () => void;
}) {
  return (
    <div className="rounded-xl p-3.5 border border-blue-200/70 bg-blue-50/40">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-semibold text-sm text-foreground">
              {t.medicamentos?.length
                ? t.medicamentos.length === 1
                  ? t.medicamentos[0].medicamento
                  : `${t.medicamentos.length} fármacos`
                : t.medicamento}
            </p>
            {t.patologia && (
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                {t.patologia}
              </span>
            )}
            {t.prioridad && (
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-card text-muted-foreground border border-border">
                {t.prioridad}
              </span>
            )}
          </div>
          {t.medicamentos?.length ? (
            <ul className="space-y-0.5">
              {t.medicamentos.map((m) => (
                <li
                  key={m.id}
                  className="font-mono text-xs text-muted-foreground"
                >
                  <span className="text-foreground font-medium">
                    {m.medicamento}
                  </span>{" "}
                  · {m.dosis} · {m.via} · {m.frecuencia}
                  {m.duracionDias ? ` · ${m.duracionDias} días` : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-mono text-xs text-muted-foreground">
              {t.dosis} · {t.via} · {t.frecuencia}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {t.resultado && (
            <span className="text-[11px] font-semibold font-mono px-2 py-0.5 rounded-full bg-card border border-border text-foreground">
              {t.resultado}
            </span>
          )}
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Editar tratamiento ${t.medicamento}`}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
          >
            <Pencil size={13} />
          </button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {fmtDateTime(t.fechaInicio)}{" "}
        {t.fechaFin ? `→ ${fmtDate(t.fechaFin)}` : "→ En curso"} · Motivo:{" "}
        {t.motivo}
      </p>
      {t.observaciones && (
        <p className="text-xs text-muted-foreground mt-1 italic">
          {t.observaciones}
        </p>
      )}
      <p className="text-[11px] font-mono text-muted-foreground mt-1.5">
        Responsable: {t.responsable}
      </p>
    </div>
  );
}

function EvaluacionCard({
  ev,
  onEdit,
}: {
  ev: EvaluacionRecord;
  onEdit: () => void;
}) {
  return (
    <div className="rounded-xl p-3.5 border border-rose-200/70 bg-rose-50/40">
      <div className="flex items-start justify-between gap-2 mb-1">
        <div>
          <p className="font-semibold text-sm text-foreground">
            Evaluación: {ev.estadoGeneral}
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            Mucosas: {ev.colorMucosas} · Reflejo: {ev.reflejoSuccion}
            {ev.heces ? ` · Heces: ${ev.heces}` : ""}
            {ev.temperatura != null ? ` · Temp: ${ev.temperatura}°C` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar evaluación del ${fmtDate(ev.fecha)}`}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
        >
          <Pencil size={13} />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        Fecha: {fmtDate(ev.fecha)}
      </p>
      {ev.observaciones && (
        <p className="text-xs text-muted-foreground mt-1 italic">
          {ev.observaciones}
        </p>
      )}
      {ev.responsable && (
        <p className="text-[11px] font-mono text-muted-foreground mt-1.5">
          Responsable: {ev.responsable}
        </p>
      )}
    </div>
  );
}

function VacunaCard({ v, onEdit }: { v: VacunaRecord; onEdit: () => void }) {
  return (
    <div className="rounded-xl p-3.5 border border-violet-200/70 bg-violet-50/40">
      <div className="flex items-start justify-between gap-2 mb-1">
        <div>
          <p className="font-semibold text-sm text-foreground">{v.nombre}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {v.laboratorio
              ? `${v.laboratorio} · Lote: ${v.lote ?? "—"}`
              : `Lote: ${v.lote ?? "—"}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar vacuna ${v.nombre}`}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
        >
          <Pencil size={13} />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        Aplicación: {fmtDate(v.fecha)}
        {v.proximaDosis ? ` · Próxima: ${fmtDate(v.proximaDosis)}` : ""}
      </p>
      {v.observaciones && (
        <p className="text-xs text-muted-foreground mt-1 italic">
          {v.observaciones}
        </p>
      )}
      <p className="text-[11px] font-mono text-muted-foreground mt-1.5">
        Responsable: {v.responsable}
      </p>
    </div>
  );
}
