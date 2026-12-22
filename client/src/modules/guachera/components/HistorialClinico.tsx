// ── Animales (antes Historial Clínico) — Vista principal ───────
// Absorbe la lista filtrable de animales de Guachera, el despliegue por fila
// con egreso/muerte conectados al backend, edición local y eventos clínicos.

import { useCallback, useEffect, useMemo, useState } from "react";
import { listGroupEvents } from "../adapters/pensApi.ts";
import { withGroupTreatments, type GroupEvent } from "../domain/groupEvents.ts";
import { useViewportTier } from "../../../hooks/useViewportTier";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ScanLine,
  Search,
} from "lucide-react";
import type { Ternero } from "../../../types";
import type {
  EvaluacionRecord,
  EventoTipo,
} from "../../../app/data/clinicalTypes";
import { StageBadge, StatusPill } from "../../../components/ui/display";
import { diasEnGuachera } from "../../../utils/dates";
import { animalNumber } from "../../../utils/ids";
import {
  formatDayMonth,
  getActiveTratamiento,
} from "../../../utils/mobileClinical";
import { getSemanaActual, STAGE_META } from "../../../utils/stages";
import ExitDialog from "./ExitDialog";
import type { ExitReadiness } from "../hooks/useGuacheraState";
import {
  nextClinicalId,
  useClinicalLocalStore,
} from "../../../hooks/useClinicalLocalStore";
import { useStaff } from "../../usuarios";
import ClinicalEventModal, {
  type ClinicalEditTarget,
} from "./ClinicalEventModal";
import AnimalExpandedDetail, {
  getHealthBadge,
  getLatestPeso,
} from "./AnimalExpandedDetail";
import { MobileAnimalDetail, MobileAnimalEvents } from "./MobileAnimalDetail";
import { TratamientoScreenMobile } from "./TratamientoScreenMobile";
import TabletAnimalDetail from "./TabletAnimalDetail";
import FeedingDelayDialog from "./FeedingDelayDialog";
import ImmunityDialog from "./ImmunityDialog";
import type { Immunity } from "../hooks/useImmunity";
import type { AddEventKind } from "../domain/addEvents";
import type { FeedingDelays } from "../hooks/useMilk";

type MobileFilter = "todos" | "M" | "H" | "tratamiento";

const MOBILE_FILTERS: ReadonlyArray<{ id: MobileFilter; label: string }> = [
  { id: "todos", label: "Todos" },
  { id: "M", label: "Machos" },
  { id: "H", label: "Hembras" },
  { id: "tratamiento", label: "En tratamiento" },
];

interface HistorialClinicoProps {
  userNombre: string;
  /** Calf to open on mount, e.g. from an alert's "Ir al animal" (spec 022 R-06). */
  initialDetailId?: string | null;
  ingresadosTerneros?: Ternero[];
  exitReadiness?: Record<string, ExitReadiness>;
  exitReadinessLoading?: boolean;
  exitReadinessError?: string | null;
  exitingId?: string | null;
  exitError?: string | null;
  onExit?: (id: string) => Promise<boolean>;
  clearExitError?: () => void;
  onRequestDeath?: (t: Ternero) => void;
  setServerTerneros?: React.Dispatch<React.SetStateAction<Ternero[]>>;
  /** The panel's feeding delays, so a delay set here updates the milk order (feature 026 S6). */
  feedingDelays?: FeedingDelays;
  /** The panel's immunity records (feature 027). */
  immunity?: Immunity;
}

export default function HistorialClinico({
  userNombre,
  initialDetailId = null,
  ingresadosTerneros,
  exitReadiness = {},
  exitReadinessLoading = false,
  exitReadinessError = null,
  exitingId = null,
  exitError = null,
  onExit = async () => false,
  clearExitError = () => {},
  onRequestDeath = () => {},
  setServerTerneros,
  feedingDelays,
  immunity,
}: HistorialClinicoProps) {
  const actingEmail = useStaff().current.email;
  const store = useClinicalLocalStore(actingEmail);
  // Spec 024 S4: treatments applied to a group come from the server and show in each animal's history.
  const [groupEvents, setGroupEvents] = useState<GroupEvent[]>([]);
  useEffect(() => {
    let active = true;
    listGroupEvents()
      .then((events) => {
        if (active) setGroupEvents(events);
      })
      .catch(() => {
        // Without the server the history keeps the local records only.
      });
    return () => {
      active = false;
    };
  }, []);
  const getClinica = useCallback(
    (id: string) => withGroupTreatments(store.getClinica(id), groupEvents),
    [store.getClinica, groupEvents],
  );
  const tier = useViewportTier(); // "mobile" | "tablet" | "desktop"
  const isMobile = tier === "mobile";
  const isTablet = tier === "tablet";
  const [search, setSearch] = useState("");
  const [filterEtapa, setFilterEtapa] = useState("todas");
  const [filterSexo, setFilterSexo] = useState("todos");
  const [filterTratamiento, setFilterTratamiento] = useState(false);
  const [filterEstado, setFilterEstado] = useState<
    "activos" | "egresados" | "todos"
  >("activos");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(initialDetailId);
  type MobileSubView = "detail" | "events" | "treatments";
  const [mobileSubView, setMobileSubView] = useState<MobileSubView>("detail");
  //const [showAllEvents, setShowAllEvents] = useState(false);

  const [eventModalMode, setEventModalMode] = useState<EventoTipo | null>(null);
  const [eventModalTargetId, setEventModalTargetId] = useState<string | null>(
    null,
  );
  const [editTarget, setEditTarget] = useState<ClinicalEditTarget | null>(null);

  const [exitTarget, setExitTarget] = useState<Ternero | null>(null);
  const [exitSuccess, setExitSuccess] = useState<string | null>(null);

  // Deduplicate by id and merge local edits persisted in localStorage
  const animales = useMemo(() => {
    const seen = new Set<string>();
    return (ingresadosTerneros ?? [])
      .filter((t) => {
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      })
      .map((t) => store.applyAnimalEdits(t));
  }, [ingresadosTerneros, store.applyAnimalEdits]);

  const activosCount = useMemo(
    () => animales.filter((t) => t.estadoPreparto === "INGRESADO").length,
    [animales],
  );

  const filteredAnimales = useMemo(() => {
    const q = search.toLowerCase().trim();
    return animales.filter((a) => {
      if (filterEstado === "activos" && a.estadoPreparto !== "INGRESADO")
        return false;
      if (filterEstado === "egresados" && a.estadoPreparto !== "EGRESADO")
        return false;
      if (filterEtapa === "sin-etapa" && a.etapaActual) return false;
      if (
        filterEtapa !== "todas" &&
        filterEtapa !== "sin-etapa" &&
        a.etapaActual !== filterEtapa
      ) {
        return false;
      }
      if (filterSexo !== "todos" && a.sexo !== filterSexo) return false;
      if (
        filterTratamiento &&
        !getActiveTratamiento(getClinica(a.id).tratamientos)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (a.caravana && a.caravana.toLowerCase().includes(q)) ||
        (a.botonIdentificatorio &&
          a.botonIdentificatorio.toLowerCase().includes(q)) ||
        (a.senasaId && a.senasaId.toLowerCase().includes(q)) ||
        (a.vacaMadre && a.vacaMadre.toLowerCase().includes(q))
      );
    });
  }, [
    animales,
    search,
    filterEtapa,
    filterSexo,
    filterEstado,
    filterTratamiento,
    getClinica,
  ]);

  const selectedTabletAnimal = useMemo(() => {
    if (!isTablet) return null;
    if (detailId) {
      return (
        filteredAnimales.find((a) => a.id === detailId) ??
        filteredAnimales[0] ??
        null
      );
    }
    return filteredAnimales[0] ?? null;
  }, [isTablet, detailId, filteredAnimales]);

  const pg = usePagination(filteredAnimales);
  const paginatedAnimales = pg.items;

  function resetPagination() {
    pg.reset();
    setExpandedId(null);
  }

  function handlePageChange(nextPage: number) {
    pg.setPage(nextPage);
    setExpandedId(null);
  }

  function openExit(t: Ternero) {
    setExitSuccess(null);
    clearExitError();
    setExitTarget(t);
  }

  async function handleExitConfirm(id: string): Promise<boolean> {
    const ok = await onExit(id);
    if (ok) {
      const label = exitTarget ? animalNumber(exitTarget) : id;
      setExitSuccess(`Ternero egresado: ${label}.`);
      setExpandedId((prev) => (prev === id ? null : prev));
    }
    return ok;
  }

  function handleSaveAnimalEdits(
    terneroId: string,
    edits: Parameters<typeof store.saveAnimalEdits>[1],
  ) {
    store.saveAnimalEdits(terneroId, edits, userNombre);
    if (setServerTerneros) {
      setServerTerneros((prev) =>
        prev.map((t) => (t.id === terneroId ? { ...t, ...edits } : t)),
      );
    }
  }

  // Calf whose feeding delay dialog is open (feature 026 S6).
  const [delayCalfId, setDelayCalfId] = useState<string | null>(null);
  // Calf whose immunity dialog is open (feature 027).
  const [immunityCalfId, setImmunityCalfId] = useState<string | null>(null);

  function openCreateEvent(terneroId: string, tipo: AddEventKind) {
    if (tipo === "atraso") {
      setDelayCalfId(terneroId);
      return;
    }
    if (tipo === "inmunidad") {
      immunity?.clearError();
      setImmunityCalfId(terneroId);
      return;
    }
    setEditTarget(null);
    setEventModalTargetId(terneroId);
    setEventModalMode(tipo);
  }

  function openEditEvent(terneroId: string, target: ClinicalEditTarget) {
    setEventModalMode(null);
    setEventModalTargetId(terneroId);
    setEditTarget(target);
  }

  function handleQuickEval(terneroId: string) {
    const rec: EvaluacionRecord = {
      id: nextClinicalId("EVL"),
      terneroId,
      fecha: new Date().toISOString(),
      estadoGeneral: "Estable",
      colorMucosas: "Rosado",
      reflejoSuccion: "Normal",
      heces: "Normales",
      responsable: userNombre,
      observaciones: "Evaluación rápida — sin novedades",
    };
    store.addEvaluacion(terneroId, rec);
  }

  const activeMobileFilter: MobileFilter = filterTratamiento
    ? "tratamiento"
    : filterSexo === "M"
      ? "M"
      : filterSexo === "H"
        ? "H"
        : "todos";

  function selectMobileFilter(next: MobileFilter) {
    resetPagination();
    if (next === "tratamiento") {
      setFilterSexo("todos");
      setFilterTratamiento(true);
      return;
    }
    setFilterTratamiento(false);
    setFilterSexo(next);
  }

  const mobileDetailTernero =
    isMobile && detailId
      ? (animales.find((a) => a.id === detailId) ?? null)
      : null;

  const activeDetailTernero = useMemo(() => {
    if (isMobile) {
      return detailId
        ? (animales.find((a) => a.id === detailId) ?? null)
        : null;
    }
    if (isTablet) {
      return selectedTabletAnimal;
    }
    return null;
  }, [isMobile, isTablet, detailId, animales, selectedTabletAnimal]);

  const modals = (
    <>
      {exitTarget && (
        <ExitDialog
          ternero={exitTarget}
          readiness={exitReadiness[exitTarget.id] ?? null}
          submitting={exitingId !== null}
          error={exitError}
          onClose={() => setExitTarget(null)}
          onConfirm={handleExitConfirm}
          onClearError={clearExitError}
        />
      )}

      {feedingDelays && delayCalfId ? (
        <FeedingDelayDialog
          open
          target={animalNumber(animales.find((t) => t.id === delayCalfId) ?? {})}
          initialWeeks={feedingDelays.delays[delayCalfId] ?? 0}
          saving={feedingDelays.savingId === delayCalfId}
          error={feedingDelays.error}
          onSave={(weeks) => feedingDelays.setDelay(delayCalfId, weeks)}
          onClose={() => setDelayCalfId(null)}
        />
      ) : null}

      {immunity && immunityCalfId ? (() => {
        const calf = animales.find((t) => t.id === immunityCalfId);
        return calf ? (
          <ImmunityDialog
            open
            target={animalNumber(calf)}
            birthDateTime={calf.fechaNacimiento}
            colostrumBrix={calf.brixCalostro}
            current={immunity.records[calf.id]}
            saving={immunity.savingId === calf.id}
            error={immunity.error}
            onSave={(serumBrix, measuredAt) => immunity.save(calf.id, serumBrix, measuredAt)}
            onClose={() => setImmunityCalfId(null)}
          />
        ) : null;
      })() : null}

      {eventModalTargetId && (
        <ClinicalEventModal
          open={eventModalMode !== null || editTarget !== null}
          mode={eventModalMode}
          editTarget={editTarget}
          terneroId={eventModalTargetId}
          userNombre={userNombre}
          protocolos={store.protocolos}
          onClose={() => {
            setEventModalMode(null);
            setEditTarget(null);
            setEventModalTargetId(null);
          }}
          onAddTratamientos={(recs) =>
            store.addTratamientos(eventModalTargetId, recs)
          }
          onUpdateTratamiento={(rec) =>
            store.updateTratamiento(eventModalTargetId, rec)
          }
          onAddVacuna={(rec) => store.addVacuna(eventModalTargetId, rec)}
          onUpdateVacuna={(rec) => store.updateVacuna(eventModalTargetId, rec)}
          onAddPesaje={(rec) => store.addPesaje(eventModalTargetId, rec)}
          onUpdatePesaje={(rec) => store.updatePesaje(eventModalTargetId, rec)}
          onAddEvaluacion={(rec) =>
            store.addEvaluacion(eventModalTargetId, rec)
          }
          onUpdateEvaluacion={(rec) =>
            store.updateEvaluacion(eventModalTargetId, rec)
          }
        />
      )}
    </>
  );

  if (isMobile && mobileDetailTernero) {
    const clinica = getClinica(mobileDetailTernero.id);

    return (
      <>
        {mobileSubView === "events" ? (
          <MobileAnimalEvents
            ternero={mobileDetailTernero}
            data={clinica}
            onBack={() => setMobileSubView("detail")}
            onOpenEditEvent={(target) =>
              openEditEvent(mobileDetailTernero.id, target)
            }
          />
        ) : mobileSubView === "treatments" ? (
          <TratamientoScreenMobile
            ternero={mobileDetailTernero}
            data={clinica}
            onBack={() => setMobileSubView("detail")}
            onEditCard={(card) =>
              openEditEvent(mobileDetailTernero.id, {
                kind: "tratamiento",
                id: card.recordId,
              })
            }
          />
        ) : (
          <MobileAnimalDetail
            ternero={mobileDetailTernero}
            immunity={immunity?.records[mobileDetailTernero.id]}
            data={clinica}
            userNombre={userNombre}
            exitingId={exitingId}
            onBack={() => {
              setDetailId(null);
              setMobileSubView("detail");
            }}
            onOpenExit={openExit}
            onRequestDeath={onRequestDeath}
            onSaveAnimalEdits={handleSaveAnimalEdits}
            onOpenCreateEvent={(tipo) =>
              openCreateEvent(mobileDetailTernero.id, tipo)
            }
            onOpenEditEvent={(target) =>
              openEditEvent(mobileDetailTernero.id, target)
            }
            onOpenAllEvents={() => setMobileSubView("events")}
            onOpenTratamientos={() => setMobileSubView("treatments")}
          />
        )}
        {modals}
      </>
    );
  }

  return (
    <>
      <div className="flex-1 min-h-0 flex flex-col">
        {isTablet ? (
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* Panel izquierdo: lista compacta + Escanear */}
            <aside className="w-[260px] shrink-0 flex flex-col border-r border-border bg-muted/30">
              <div className="p-3 space-y-2.5 border-b border-border bg-background">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-serif text-xl font-bold text-foreground">
                    Animales
                  </h2>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground tabular-nums">
                    {activosCount} activos
                  </span>
                </div>
                <div className="relative">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      resetPagination();
                    }}
                    placeholder="Buscar caravana"
                    aria-label="Buscar animal"
                    className="h-9 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MOBILE_FILTERS.map(({ id, label }) => {
                    const active = activeMobileFilter === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectMobileFilter(id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? "bg-foreground text-background"
                            : "border border-border bg-card text-foreground"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                <p className="px-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {filteredAnimales.length} animales
                </p>
                {paginatedAnimales.map((t) => {
                  const clinica = getClinica(t.id);
                  const health = getHealthBadge(clinica.evaluaciones);
                  const peso =
                    getLatestPeso(clinica.pesajes) ??
                    (t.peso > 0 ? t.peso : null);
                  const active = selectedTabletAnimal?.id === t.id;
                  const tratamiento = getActiveTratamiento(
                    clinica.tratamientos,
                  );
                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl border overflow-hidden transition-colors ${
                        active
                          ? "border-primary bg-card ring-1 ring-primary/30"
                          : "border-border bg-card/90 hover:bg-card"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setDetailId(t.id)}
                        className="w-full text-left p-3 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-muted-foreground text-[10px]">
                              Caravana
                            </span>
                            <span className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">
                              {animalNumber(t)}
                            </span>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${health.cls}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${health.dot}`}
                            />
                            {health.label}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              t.sexo === "H"
                                ? "bg-pink-100 text-pink-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {t.sexo === "H" ? "Hembra" : "Macho"}
                          </span>
                          <span className="font-mono font-semibold text-foreground tabular-nums">
                            {peso ? `${peso} kg` : "—"}
                          </span>
                        </div>
                      </button>

                      {tratamiento && (
                        <div className="flex items-start gap-1.5 border-t border-amber-200/90 bg-amber-100/75 px-3 py-1.5 text-[11px] leading-snug font-medium text-amber-900">
                          <AlertTriangle
                            size={12}
                            className="mt-0.5 shrink-0"
                          />
                          <span className="min-w-0">
                            {tratamiento.patologia || tratamiento.motivo}
                            {tratamiento.fechaFin
                              ? ` · hasta ${formatDayMonth(tratamiento.fechaFin)}`
                              : " · en curso"}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
                <Pagination page={pg} onPageChange={handlePageChange} label="animales" />
              </div>

              <div className="shrink-0 p-3 border-t border-border bg-background">
                <button
                  type="button"
                  disabled
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  <ScanLine size={16} />
                  Escanear
                </button>
              </div>
            </aside>

            {/* Panel derecho: ficha del animal seleccionado */}
            <section className="flex-1 min-w-0 overflow-y-auto p-5">
              {selectedTabletAnimal ? (
                <TabletAnimalDetail
                  ternero={selectedTabletAnimal}
                  immunity={immunity?.records[selectedTabletAnimal.id]}
                  data={getClinica(selectedTabletAnimal.id)}
                  userNombre={userNombre}
                  readiness={exitReadiness[selectedTabletAnimal.id]}
                  readinessLoading={exitReadinessLoading}
                  exitingId={exitingId}
                  onOpenExit={openExit}
                  onRequestDeath={onRequestDeath}
                  onSaveAnimalEdits={handleSaveAnimalEdits}
                  onOpenCreateEvent={(tipo) =>
                    openCreateEvent(selectedTabletAnimal.id, tipo)
                  }
                  onOpenEditEvent={(target) =>
                    openEditEvent(selectedTabletAnimal.id, target)
                  }
                  onQuickEval={() => handleQuickEval(selectedTabletAnimal.id)}
                />
              ) : (
                <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  Seleccioná un animal para ver su historial.
                </div>
              )}
            </section>
          </div>
        ) : (
          <>
            {isMobile && (
              <header className="flex-shrink-0 space-y-3 border-b border-border bg-background px-4 pb-3 pt-5">
                <h2 className="font-serif text-2xl font-bold text-foreground">
                  Animales
                </h2>
                <div className="flex items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        resetPagination();
                      }}
                      placeholder="Buscar caravana o botón"
                      aria-label="Buscar animal"
                      className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
                    />
                  </div>

                  <button
                    type="button"
                    disabled
                    aria-label="Escanear caravana"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ScanLine size={18} />
                  </button>
                </div>

                <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div
                    className="flex w-max gap-2"
                    role="group"
                    aria-label="Filtrar animales"
                  >
                    {MOBILE_FILTERS.map(({ id, label }) => {
                      const active = activeMobileFilter === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => selectMobileFilter(id)}
                          className={`h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                            active
                              ? "bg-foreground text-background"
                              : "border border-border bg-card text-foreground"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </header>
            )}

            <div
              className={
                isMobile
                  ? "flex-1 overflow-y-auto px-4 pb-5 pt-3"
                  : "flex-1 overflow-y-auto px-4 sm:px-6 py-5"
              }
            >
              <div className="max-w-5xl mx-auto space-y-4">
                {/* ── Header ── */}
                {!isMobile && (
                  <div>
                    <h2 className="font-serif text-xl text-foreground">
                      Animales en Guachera
                    </h2>
                  </div>
                )}

                {/* ── Feedback inline de egreso/readiness ── */}
                {exitSuccess && (
                  <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2.5 text-sm">
                    <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
                    <span>{exitSuccess}</span>
                  </div>
                )}
                {exitReadinessError && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2.5 text-sm">
                    <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
                    <span>
                      {exitReadinessError} El egreso sigue disponible.
                    </span>
                  </div>
                )}

                {/* ── Barra de búsqueda y filtros ── */}
                {!isMobile && (
                  <div className="bg-card border border-border rounded-xl p-3.5 space-y-3">
                    <div className="relative">
                      <Search
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <input
                        value={search}
                        onChange={(e) => {
                          setSearch(e.target.value);
                          resetPagination();
                        }}
                        placeholder="Buscar por caravana, botón RFID o Número de vaca madre..."
                        aria-label="Buscar animal"
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/25"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <select
                        value={filterEstado}
                        onChange={(e) => {
                          setFilterEstado(
                            e.target.value as "activos" | "egresados" | "todos",
                          );
                          resetPagination();
                        }}
                        aria-label="Filtrar por estado"
                        className="px-3 py-2 bg-background border border-border rounded-xl text-xs font-medium text-foreground"
                      >
                        <option value="activos">Activos en Guachera</option>
                        <option value="egresados">Egresados</option>
                        <option value="todos">Todos los animales</option>
                      </select>

                      <select
                        value={filterEtapa}
                        onChange={(e) => {
                          setFilterEtapa(e.target.value);
                          resetPagination();
                        }}
                        aria-label="Filtrar por etapa"
                        className="px-3 py-2 bg-background border border-border rounded-xl text-xs font-medium text-foreground"
                      >
                        <option value="todas">Todas las etapas</option>
                        {(
                          [
                            "RECIBIDOR",
                            "JAULAS",
                            "TRANSICION",
                            "CORRAL",
                            "DESLECHADA",
                            "DESLECHADO",
                          ] as const
                        ).map((s) => (
                          <option key={s} value={s}>
                            {STAGE_META[s]?.label || s}
                          </option>
                        ))}
                        <option value="sin-etapa">Sin etapa</option>
                      </select>

                      <select
                        value={filterSexo}
                        onChange={(e) => {
                          setFilterSexo(e.target.value);
                          resetPagination();
                        }}
                        aria-label="Filtrar por sexo"
                        className="px-3 py-2 bg-background border border-border rounded-xl text-xs font-medium text-foreground"
                      >
                        <option value="todos">Todos los sexos</option>
                        <option value="H">Hembras</option>
                        <option value="M">Machos</option>
                      </select>
                    </div>
                  </div>
                )}

                {isMobile && (
                  <p
                    aria-live="polite"
                    className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground"
                  >
                    {filteredAnimales.length}{" "}
                    {filteredAnimales.length === 1 ? "animal" : "animales"}
                  </p>
                )}

                {/* ── Empty state ── */}
                {filteredAnimales.length === 0 ? (
                  <div className="bg-card border border-border rounded-xl px-6 py-12 text-center">
                    <p className="font-serif text-lg text-foreground mb-1">
                      {animales.length === 0
                        ? "No hay animales en guachera"
                        : "Sin resultados con esos filtros"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {animales.length === 0
                        ? "Cuando ingresen terneros a Guachera aparecerán aquí para gestionar su historial."
                        : "Probá limpiando la búsqueda o cambiando los filtros de etapa, sexo o estado."}
                    </p>
                  </div>
                ) : (
                  <>
                    {/* ── Desktop Table ── */}
                    {!isMobile ? (
                      <div className="bg-card border border-border rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-muted border-b border-border">
                                {[
                                  "Caravana",
                                  "Sexo",
                                  "Días en guachera",
                                  "",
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
                              {paginatedAnimales.map((t) => {
                                const isExpanded = expandedId === t.id;
                                const clinica = getClinica(t.id);
                                const health = getHealthBadge(
                                  clinica.evaluaciones,
                                );
                                const readiness = exitReadiness[t.id];
                                const peso =
                                  getLatestPeso(clinica.pesajes) ??
                                  (t.peso > 0 ? t.peso : null);
                                return (
                                  <FragmentRow
                                    key={t.id}
                                    ternero={t}
                                    isExpanded={isExpanded}
                                    healthDot={health.dot}
                                    peso={peso}
                                    onToggle={() =>
                                      setExpandedId((prev) =>
                                        prev === t.id ? null : t.id,
                                      )
                                    }
                                  >
                                    <AnimalExpandedDetail
                                      ternero={t}
                                      immunity={immunity?.records[t.id]}
                                      data={clinica}
                                      userNombre={userNombre}
                                      readiness={readiness}
                                      readinessLoading={exitReadinessLoading}
                                      exitingId={exitingId}
                                      onOpenExit={openExit}
                                      onRequestDeath={onRequestDeath}
                                      onSaveAnimalEdits={handleSaveAnimalEdits}
                                      onOpenCreateEvent={(tipo) => openCreateEvent(t.id, tipo)}
                                      onOpenEditEvent={(target) => {
                                        setEventModalMode(null);
                                        setEventModalTargetId(t.id);
                                        setEditTarget(target);
                                      }}
                                      onQuickEval={() => handleQuickEval(t.id)}
                                    />
                                  </FragmentRow>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      /* ── Mobile Cards (360px friendly) ── */
                      <div className="space-y-3">
                        {paginatedAnimales.map((t) => {
                          const clinica = getClinica(t.id);
                          const health = getHealthBadge(clinica.evaluaciones);
                          const peso =
                            getLatestPeso(clinica.pesajes) ??
                            (t.peso > 0 ? t.peso : null);
                          const tratamiento = getActiveTratamiento(
                            clinica.tratamientos,
                          );
                          const semana = t.fechaIngresoGuachera
                            ? getSemanaActual(t.fechaIngresoGuachera)
                            : null;
                          const sexLabel = t.sexo === "M" ? "Macho" : "Hembra";
                          const sexCls =
                            t.sexo === "M"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-pink-100 text-pink-800";
                          return (
                            <div
                              key={t.id}
                              className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileSubView("detail");
                                  setDetailId(t.id);
                                }}
                                className="w-full text-left px-4 py-3.5 transition-colors active:bg-muted/40"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                      Caravana
                                    </p>
                                    <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">
                                      {animalNumber(t)}
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5 pt-1">
                                    <span
                                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${health.cls}`}
                                    >
                                      <span
                                        className={`h-1.5 w-1.5 rounded-full ${health.dot}`}
                                      />
                                      {health.label}
                                    </span>
                                    <ChevronRight
                                      size={18}
                                      className="text-muted-foreground"
                                    />
                                  </div>
                                </div>

                                <div className="mt-2.5 flex items-end justify-between gap-3">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${sexCls}`}
                                    >
                                      {sexLabel}
                                    </span>
                                    {semana !== null && (
                                      <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                                        S{semana}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[15px] font-bold text-foreground">
                                    {peso ? `${peso} kg` : "—"}
                                  </span>
                                </div>
                              </button>

                              {tratamiento && (
                                <div className="flex items-start gap-1.5 border-t border-amber-200 bg-amber-100/70 px-4 py-2 text-[12px] font-medium text-amber-900">
                                  <AlertTriangle
                                    size={13}
                                    className="mt-0.5 shrink-0"
                                  />
                                  <span>
                                    {tratamiento.patologia ||
                                      tratamiento.motivo}
                                    {tratamiento.fechaFin
                                      ? ` · tratamiento hasta ${formatDayMonth(tratamiento.fechaFin)}`
                                      : " · tratamiento en curso"}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <Pagination page={pg} onPageChange={handlePageChange} label="animales" />
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
      {/* ── Modales ── */}
      {modals}
    </>
  );
}

function FragmentRow({
  ternero,
  isExpanded,
  healthDot,
  peso,
  onToggle,
  children,
}: {
  ternero: Ternero;
  isExpanded: boolean;
  healthDot: string;
  peso: number | null;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        tabIndex={0}
        aria-expanded={isExpanded}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50 ${
          isExpanded ? "bg-muted/50" : "hover:bg-muted/40"
        }`}
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${healthDot}`}
            />
            <div>
              <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">
                {animalNumber(ternero)}
              </p>
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-xs text-muted-foreground">
          <p>{ternero.sexo === "M" ? "Macho" : "Hembra"}</p>
          {peso && <p className="font-mono text-[11px]">{peso} kg</p>}
        </td>
        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
          {ternero.fechaIngresoGuachera ? (
            <>
              <p>S{getSemanaActual(ternero.fechaIngresoGuachera)}</p>
              <p className="text-[11px]">
                {diasEnGuachera(ternero.fechaIngresoGuachera)}d en guachera
              </p>
            </>
          ) : (
            "—"
          )}
        </td>
        <td className="px-4 py-3 text-right">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? "Contraer detalle" : "Desplegar detalle"}
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            {isExpanded ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}
          </button>
        </td>
      </tr>
      {isExpanded && (
        <tr className="bg-muted/20">
          <td colSpan={4} className="p-4">
            {children}
          </td>
        </tr>
      )}
    </>
  );
}
