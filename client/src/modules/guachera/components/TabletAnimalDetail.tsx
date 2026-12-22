import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Activity,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Pencil,
  Plus,
  Syringe,
} from "lucide-react";
import ImmunityCard from "./ImmunityCard";
import type { ImmunityRecord } from "../adapters/immunityApi";
import type { AddEventKind } from "../domain/addEvents";
import type { Ternero } from "../../../types";
import type {
  AnimalClinicalData,
  EvaluacionRecord,
  EventoTipo,
  PesajeRecord,
  TratamientoRecord,
  VacunaRecord,
} from "../../../app/data/clinicalTypes";
import type { ClinicalEditTarget } from "./ClinicalEventModal";
import type { ExitReadiness } from "../hooks/useGuacheraState";
import { animalNumber, formatAnimalId } from "../../../utils/ids";
import { STAGE_META } from "../../../utils/stages";
import {
  formatDayMonth,
  getActiveTratamiento,
} from "../../../utils/mobileClinical";
import { getHealthBadge, getLatestPeso } from "./AnimalExpandedDetail";

interface TabletAnimalDetailProps {
  ternero: Ternero;
  data: AnimalClinicalData;
  userNombre: string;
  readiness?: ExitReadiness;
  readinessLoading?: boolean;
  exitingId?: string | null;
  onOpenExit: (t: Ternero) => void;
  onRequestDeath: (t: Ternero) => void;
  onSaveAnimalEdits: (
    terneroId: string,
    edits: {
      caravana?: string;
      botonIdentificatorio?: string;
      vacaMadre?: string;
      sexo?: "M" | "H";
      peso?: number;
      fechaIngresoGuachera?: string;
    },
  ) => void;
  onOpenCreateEvent: (tipo: AddEventKind) => void;
  onOpenEditEvent: (target: ClinicalEditTarget) => void;
  onQuickEval: () => void;
  onOpenTratamientos?: () => void;
  /** Feature 027: the calf's serum Brix record, if any. */
  immunity?: ImmunityRecord;
}

type TimelineItem =
  | {
      kind: "eval-group";
      id: string;
      timestamp: number;
      dateLabel: string;
      count: number;
      latest: EvaluacionRecord;
    }
  | {
      kind: "tratamiento";
      id: string;
      timestamp: number;
      dateLabel: string;
      record: TratamientoRecord;
    }
  | {
      kind: "vacuna";
      id: string;
      timestamp: number;
      dateLabel: string;
      record: VacunaRecord;
    }
  | {
      kind: "pesaje";
      id: string;
      timestamp: number;
      dateLabel: string;
      record: PesajeRecord;
    };

function formatShortDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });
}

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
  });
  const time = d.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${day} · ${time}`;
}

function getRemainingDaysLabel(fechaFin?: string): string | null {
  if (!fechaFin) return null;
  const end = new Date(fechaFin);
  if (Number.isNaN(end.getTime())) return null;
  const diffDays = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  if (diffDays <= 0) return "Vence hoy";
  if (diffDays === 1) return "Queda 1 día";
  return `Quedan ${diffDays} días`;
}

function isTratamientoActivo(t: TratamientoRecord): boolean {
  const status = (t.estado ?? "").toLowerCase();
  if (status.includes("curso") || status.includes("activ")) return true;
  if (!t.fechaFin) return true;
  const end = new Date(t.fechaFin);
  return Number.isNaN(end.getTime()) || end.getTime() >= Date.now() - 86_400_000;
}

export default function TabletAnimalDetail({
  ternero,
  data,
  onSaveAnimalEdits,
  onOpenCreateEvent,
  onOpenEditEvent,
  onOpenTratamientos,
  immunity,
}: TabletAnimalDetailProps) {
  const [activeTab, setActiveTab] = useState<"tratamientos" | "vacunas">(
    "tratamientos",
  );
  const [editingMeta, setEditingMeta] = useState(false);
  const [expandedCompactIds, setExpandedCompactIds] = useState<Set<string>>(
    () => new Set(),
  );

  const latestPeso = useMemo(
    () => getLatestPeso(data.pesajes) ?? (ternero.peso > 0 ? ternero.peso : null),
    [data.pesajes, ternero.peso],
  );

  const [botonDraft, setBotonDraft] = useState(
    ternero.botonIdentificatorio ?? "",
  );
  const [madreDraft, setMadreDraft] = useState(ternero.vacaMadre ?? "");
  const [sexoDraft, setSexoDraft] = useState<"M" | "H">(
    ternero.sexo === "H" ? "H" : "M",
  );
  const [ingresoDraft, setIngresoDraft] = useState(
    ternero.fechaIngresoGuachera
      ? ternero.fechaIngresoGuachera.slice(0, 10)
      : "",
  );
  const [pesoDraft, setPesoDraft] = useState(
    latestPeso !== null ? String(latestPeso) : "",
  );

  useEffect(() => {
    setEditingMeta(false);
    setBotonDraft(ternero.botonIdentificatorio ?? "");
    setMadreDraft(ternero.vacaMadre ?? "");
    setSexoDraft(ternero.sexo === "H" ? "H" : "M");
    setIngresoDraft(
      ternero.fechaIngresoGuachera
        ? ternero.fechaIngresoGuachera.slice(0, 10)
        : "",
    );
    setPesoDraft(latestPeso !== null ? String(latestPeso) : "");
  }, [ternero.id, ternero.botonIdentificatorio, ternero.vacaMadre, ternero.sexo, ternero.fechaIngresoGuachera, latestPeso]);

  const health = getHealthBadge(data.evaluaciones);
  const activeSummary = getActiveTratamiento(data.tratamientos);

  const activeTreatments = useMemo(
    () => data.tratamientos.filter(isTratamientoActivo),
    [data.tratamientos],
  );
  const featuredTreatments = activeTreatments.slice(0, 2);
  const overflowTreatments = activeTreatments.slice(2);

  const bannerMaxEnd = useMemo(() => {
    const ends = activeTreatments
      .map((t) => t.fechaFin)
      .filter((d): d is string => Boolean(d))
      .sort();
    return ends[ends.length - 1] ?? activeSummary?.fechaFin;
  }, [activeTreatments, activeSummary]);

  const timelineItems = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    const evalsSorted = [...data.evaluaciones].sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    );

    let i = 0;
    while (i < evalsSorted.length) {
      const current = evalsSorted[i];
      const isQuick =
        current.observaciones?.toLowerCase().includes("evaluación rápida") ||
        current.observaciones?.toLowerCase().includes("sin novedades");

      if (!isQuick) {
        items.push({
          kind: "eval-group",
          id: current.id,
          timestamp: new Date(current.fecha).getTime() || 0,
          dateLabel: formatDateTime(current.fecha),
          count: 1,
          latest: current,
        });
        i += 1;
        continue;
      }

      let j = i + 1;
      while (j < evalsSorted.length) {
        const next = evalsSorted[j];
        const nextIsQuick =
          next.observaciones?.toLowerCase().includes("evaluación rápida") ||
          next.observaciones?.toLowerCase().includes("sin novedades");
        if (!nextIsQuick) break;
        j += 1;
      }

      items.push({
        kind: "eval-group",
        id: current.id,
        timestamp: new Date(current.fecha).getTime() || 0,
        dateLabel: formatDateTime(current.fecha),
        count: j - i,
        latest: current,
      });
      i = j;
    }

    for (const tr of data.tratamientos) {
      items.push({
        kind: "tratamiento",
        id: tr.id,
        timestamp: new Date(tr.fechaInicio ?? tr.fecha ?? 0).getTime() || 0,
        dateLabel: formatDateTime(tr.fechaInicio ?? tr.fecha),
        record: tr,
      });
    }

    for (const va of data.vacunas) {
      items.push({
        kind: "vacuna",
        id: va.id,
        timestamp: new Date(va.fecha ?? 0).getTime() || 0,
        dateLabel: formatDateTime(va.fecha),
        record: va,
      });
    }

    for (const pe of data.pesajes) {
      items.push({
        kind: "pesaje",
        id: pe.id,
        timestamp: new Date(pe.fecha ?? 0).getTime() || 0,
        dateLabel: formatDateTime(pe.fecha),
        record: pe,
      });
    }

    return items.sort((a, b) => b.timestamp - a.timestamp);
  }, [data.evaluaciones, data.tratamientos, data.vacunas, data.pesajes]);

  function handleSaveMeta() {
    const parsedPeso = Number(pesoDraft);
    onSaveAnimalEdits(ternero.id, {
      botonIdentificatorio: botonDraft.trim() || undefined,
      vacaMadre: madreDraft.trim() || undefined,
      sexo: sexoDraft,
      fechaIngresoGuachera: ingresoDraft || undefined,
      peso: Number.isFinite(parsedPeso) && parsedPeso > 0 ? parsedPeso : undefined,
    });
    setEditingMeta(false);
  }

  function toggleCompact(id: string) {
    setExpandedCompactIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const stageLabel = ternero.etapaActual
    ? STAGE_META[ternero.etapaActual]?.label ?? ternero.etapaActual
    : "Sin etapa";
  const sexLabel = ternero.sexo === "H" ? "Hembra" : "Macho";
  const sexPillCls =
    ternero.sexo === "H"
      ? "bg-pink-100 text-pink-800 border-pink-200"
      : "bg-blue-100 text-blue-800 border-blue-200";
  const caravanaLabel = animalNumber(ternero);

  return (
    <div className="mx-auto max-w-3xl space-y-5 text-foreground">
      {/* Encabezado: Caravana + pills + acciones */}
      <header className="space-y-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Caravana
          </p>
          <h1 className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">
            {caravanaLabel}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-violet-200 bg-violet-100/80 px-2.5 py-0.5 text-xs font-semibold text-violet-900">
            {stageLabel}
          </span>
          <span
            className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${sexPillCls}`}
          >
            {sexLabel}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${health.cls}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${health.dot}`} />
            {health.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <button
            type="button"
            onClick={() => (editingMeta ? handleSaveMeta() : setEditingMeta(true))}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted/50"
          >
            {editingMeta ? <Check size={16} /> : <Pencil size={16} />}
            {editingMeta ? "Guardar datos" : "Editar datos"}
          </button>

          <button
            type="button"
            onClick={() => onOpenCreateEvent("atraso")}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted/50"
          >
            <Clock size={17} aria-hidden="true" />
            Atraso de alimentación
          </button>

          <button
            type="button"
            onClick={() => onOpenCreateEvent("tratamiento")}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#243817] px-4 text-sm font-semibold text-[#fbf8f1] transition-colors hover:bg-[#1c2c12]"
          >
            <Plus size={17} />
            Agregar evento
          </button>
        </div>
      </header>

      {/* Banner de tratamiento en curso */}
      {(activeSummary || activeTreatments.length > 0) && (
        <button
            type="button"
            onClick={onOpenTratamientos}
            disabled={!onOpenTratamientos}
            className="flex w-full items-center gap-3.5 rounded-2xl border border-amber-300/80 bg-[#f6e6be] px-4 py-3.5 text-left transition-colors hover:bg-[#f2dfae] disabled:cursor-default"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-200/70 text-amber-900">
              <ClipboardList size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#2b210d]">
                Tratamiento en curso
              </p>
              <p className="truncate text-xs font-medium text-[#6b5322]">
                {activeSummary?.patologia || activeSummary?.motivo || "Clínico"}
                {" · "}
                {activeTreatments.length}{" "}
                {activeTreatments.length === 1 ? "fármaco" : "fármacos"}
                {bannerMaxEnd ? ` · hasta ${formatDayMonth(bannerMaxEnd)}` : ""}
              </p>
            </div>
            {onOpenTratamientos && (
              <ChevronRight size={18} className="shrink-0 text-[#6b5322]" />
            )}
          </button>
      )}

      {/* Inmunidad (feature 027) */}
      <ImmunityCard
        birthDateTime={ternero.fechaNacimiento}
        colostrumBrix={ternero.brixCalostro}
        record={immunity}
        onRecord={ternero.estadoPreparto === "INGRESADO" ? () => onOpenCreateEvent("inmunidad") : undefined}
      />

      {/* Datos del animal */}
      <section className="space-y-2.5">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Datos del animal
        </h2>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card px-4 py-3 sm:col-span-2">
            <p className="text-[11px] font-medium text-muted-foreground">Botón</p>
            {editingMeta ? (
              <input
                value={botonDraft}
                onChange={(e) => setBotonDraft(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-sm font-semibold tabular-nums"
              />
            ) : (
              <p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
                {formatAnimalId(ternero.botonIdentificatorio)}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              Nro. madre
            </p>
            {editingMeta ? (
              <input
                value={madreDraft}
                onChange={(e) => setMadreDraft(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm font-semibold"
              />
            ) : (
              <p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
                {formatAnimalId(ternero.vacaMadre)}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">Sexo</p>
            {editingMeta ? (
              <select
                value={sexoDraft}
                onChange={(e) =>
                  setSexoDraft(e.target.value === "H" ? "H" : "M")
                }
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm font-semibold"
              >
                <option value="M">Macho</option>
                <option value="H">Hembra</option>
              </select>
            ) : (
              <p className="mt-0.5 text-base font-bold text-foreground">
                {sexLabel}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              Ingreso guachera
            </p>
            {editingMeta ? (
              <input
                type="date"
                value={ingresoDraft}
                onChange={(e) => setIngresoDraft(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-sm font-semibold"
              />
            ) : (
              <p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
                {ternero.fechaIngresoGuachera
                  ? new Date(ternero.fechaIngresoGuachera).toLocaleDateString(
                      "es-AR",
                    )
                  : "—"}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">Peso</p>
            {editingMeta ? (
              <input
                type="number"
                value={pesoDraft}
                onChange={(e) => setPesoDraft(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-sm font-semibold tabular-nums"
              />
            ) : (
              <p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
                {latestPeso !== null ? `${latestPeso} kg` : "—"}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Tabs Tratamientos / Vacunas */}
      <section className="space-y-3.5">
        <div className="grid grid-cols-2 border-b border-border">
          <button
            type="button"
            onClick={() => setActiveTab("tratamientos")}
            className={`flex items-center justify-center gap-2 border-b-2 pb-2.5 text-sm font-bold transition-colors ${
              activeTab === "tratamientos"
                ? "border-[#243817] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Tratamientos</span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-xs ${
                activeTab === "tratamientos"
                  ? "bg-[#243817] text-[#fbf8f1]"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {data.tratamientos.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("vacunas")}
            className={`flex items-center justify-center gap-2 border-b-2 pb-2.5 text-sm font-bold transition-colors ${
              activeTab === "vacunas"
                ? "border-[#243817] text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Vacunas</span>
            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
              {data.vacunas.length}
            </span>
          </button>
        </div>

        {activeTab === "tratamientos" ? (
          <div className="space-y-3">
            {featuredTreatments.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {featuredTreatments.map((tr) => {
                  const remaining = getRemainingDaysLabel(tr.fechaFin);
                  return (
                    <article
                      key={tr.id}
                      className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold leading-snug text-foreground">
                            {tr.farmaco || tr.motivo || "Tratamiento"}
                          </h3>
                          <button
                            type="button"
                            aria-label="Editar tratamiento"
                            onClick={() =>
                              onOpenEditEvent({ kind: "tratamiento", id: tr.id })
                            }
                            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <Pencil size={14} />
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-900">
                            {tr.patologia || tr.motivo || "Clínico"}
                          </span>
                          {tr.prioridad && (
                            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-muted-foreground">
                              {tr.prioridad}
                            </span>
                          )}
                        </div>

                        <div className="rounded-xl bg-[#1d1c19] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#fbf8f1] tabular-nums">
                          {[tr.dosis, tr.via, tr.frecuencia]
                            .filter(Boolean)
                            .join(" · ") || "Sin posología"}
                        </div>

                        <p className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
                          {formatShortDate(tr.fechaInicio)} →{" "}
                          {tr.fechaFin
                            ? new Date(tr.fechaFin).toLocaleDateString("es-AR")
                            : "En curso"}
                        </p>

                        {remaining && (
                          <span className="inline-flex rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                            {remaining}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 space-y-0.5 border-t border-border/60 pt-2.5 text-xs">
                        {tr.observaciones && (
                          <p className="italic text-muted-foreground">
                            {tr.observaciones}
                          </p>
                        )}
                        <p className="text-muted-foreground">
                          Responsable:{" "}
                          <span className="font-bold text-foreground">
                            {tr.responsable || "—"}
                          </span>
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                Sin tratamientos activos.
              </div>
            )}

            {overflowTreatments.map((tr) => {
              const open = expandedCompactIds.has(tr.id);
              return (
                <div
                  key={tr.id}
                  className="rounded-xl border border-border bg-card overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleCompact(tr.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/30"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {tr.farmaco || tr.motivo}
                      </span>
                      <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-900">
                        {tr.patologia || "Clínico"}
                      </span>
                    </div>
                    {open ? (
                      <ChevronDown size={16} className="text-muted-foreground" />
                    ) : (
                      <ChevronRight size={16} className="text-muted-foreground" />
                    )}
                  </button>
                  {open && (
                    <div className="border-t border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
                      <p className="font-mono text-foreground">
                        {[tr.dosis, tr.via, tr.frecuencia]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <p className="mt-1">Responsable: {tr.responsable || "—"}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.vacunas.length === 0 ? (
              <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                Sin vacunas registradas.
              </div>
            ) : (
              data.vacunas.map((va) => (
                <div
                  key={va.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {va.vacuna || va.nombre || "Vacuna"}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {formatDateTime(va.fecha)} · {va.responsable || "—"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEditEvent({ kind: "vacuna", id: va.id })
                    }
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Últimos eventos */}
      <section className="space-y-2.5 pb-4">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Últimos eventos ({timelineItems.length})
        </h2>

        <div className="space-y-2.5">
          {timelineItems.map((item) => {
            if (item.kind === "eval-group") {
              const ev = item.latest;
              return (
                <div
                  key={`ev-${item.id}`}
                  className="rounded-2xl border border-border bg-card p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fuchsia-100 text-fuchsia-700">
                        <Activity size={15} />
                      </span>
                      <span className="text-sm font-bold text-foreground">
                        {item.count > 1 ? "Evaluación rápida" : "Evaluación"}
                      </span>
                      {item.count > 1 && (
                        <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-bold text-muted-foreground">
                          ×{item.count}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {item.dateLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-muted/60 px-3 py-2">
                      <p className="text-[10px] text-muted-foreground">Mucosas</p>
                      <p className="text-xs font-bold text-foreground">
                        {ev.colorMucosas || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 px-3 py-2">
                      <p className="text-[10px] text-muted-foreground">Reflejo</p>
                      <p className="text-xs font-bold text-foreground">
                        {ev.reflejoSuccion || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/60 px-3 py-2">
                      <p className="text-[10px] text-muted-foreground">Heces</p>
                      <p className="text-xs font-bold text-foreground">
                        {ev.heces || "—"}
                      </p>
                    </div>
                  </div>

                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <Check size={14} />
                    Sin novedades
                  </p>
                </div>
              );
            }

            if (item.kind === "tratamiento") {
              const tr = item.record;
              return (
                <div
                  key={`tr-${item.id}`}
                  className="rounded-2xl border border-border bg-card p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                        <ClipboardList size={15} />
                      </span>
                      <span className="text-sm font-bold text-foreground">
                        {tr.patologia || tr.motivo || "Tratamiento"}
                      </span>
                      {isTratamientoActivo(tr) && (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          En curso
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {item.dateLabel}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground tabular-nums">
                    {[tr.dosis, tr.via, tr.frecuencia]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              );
            }

            if (item.kind === "vacuna") {
              const va = item.record;
              return (
                <div
                  key={`va-${item.id}`}
                  className="flex items-center justify-between rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                      <Syringe size={15} />
                    </span>
                    <span className="text-sm font-bold text-foreground">
                      {va.vacuna || va.nombre || "Vacuna"}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {item.dateLabel}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={`pe-${item.id}`}
                className="flex items-center justify-between rounded-2xl border border-border bg-card p-4"
              >
                <span className="text-sm font-bold text-foreground tabular-nums">
                  Pesaje: {item.record.peso} kg
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {item.dateLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
