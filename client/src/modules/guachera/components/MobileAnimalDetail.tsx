// ── Mobile Animal Detail — full-screen animal view for <768px ───
// Replaces the inline accordion on mobile: cover screen with a back header,
// fixed bottom actions (edit / add event), active-treatment banner, animal
// data and the latest events. Full event history lives in a second screen.

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Pencil,
  Pill,
  Plus,
  Scale,
  Stethoscope,
  Syringe,
} from "lucide-react";
import type { EtapaGuachera, Ternero } from "../../../types";
import type {
  AnimalLocalEdits,
  ClinicalAnimalData,
  EvaluacionRecord,
  EventoTipo,
  PesajeRecord,
  TratamientoRecord,
  VacunaRecord,
} from "../../../app/data/clinicalTypes";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "../../../app/components/ui/sheet";
import { formatAnimalId, isBackendId } from "../../../utils/ids";
import { STAGE_META, STAGE_ORDER } from "../../../utils/stages";
import { getHealthBadge, getLatestPeso } from "./AnimalExpandedDetail";
import type { ClinicalEditTarget } from "./ClinicalEventModal";

// ── Date helpers ────────────────────────────────────────────────

/** Date-only strings (YYYY-MM-DD) parse as UTC midnight; keep them local. */
function parseFecha(fecha: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ? new Date(`${fecha}T00:00:00`)
    : new Date(fecha);
}

function fmtFechaCorta(fecha?: string | null): string {
  if (!fecha) return "—";
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function fmtEventDate(fecha: string): string {
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return `${dd}/${mm}`;
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} · ${hh}:${mi}`;
}

export function formatDayMonth(fecha: string): string {
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

// ── Active treatment ────────────────────────────────────────────

/** Tratamiento vigente: sin resultado "Curado" y con fechaFin ausente o no vencida. */
export function isActiveTratamiento(t: TratamientoRecord): boolean {
  if (t.resultado === "Curado") return false;
  if (!t.fechaFin) return true;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return parseFecha(t.fechaFin).getTime() >= startOfToday.getTime();
}

export function getActiveTratamiento(
  tratamientos: TratamientoRecord[]
): TratamientoRecord | null {
  const vigentes = tratamientos.filter(isActiveTratamiento);
  if (vigentes.length === 0) return null;
  return vigentes.reduce((a, b) =>
    parseFecha(a.fechaInicio) > parseFecha(b.fechaInicio) ? a : b
  );
}

// ── Event projection ────────────────────────────────────────────

type MobileEvent =
  | { kind: "evaluacion"; id: string; fecha: string; record: EvaluacionRecord }
  | { kind: "tratamiento"; id: string; fecha: string; record: TratamientoRecord }
  | { kind: "vacuna"; id: string; fecha: string; record: VacunaRecord }
  | { kind: "pesaje"; id: string; fecha: string; record: PesajeRecord }
  | { kind: "ingreso"; id: string; fecha: string; peso: number };

function buildMobileEvents(
  data: ClinicalAnimalData,
  ternero: Ternero
): MobileEvent[] {
  const events: MobileEvent[] = [];
  if (ternero.fechaIngresoGuachera) {
    events.push({
      kind: "ingreso",
      id: `ing-${ternero.id}`,
      fecha: ternero.fechaIngresoGuachera,
      peso: data.pesajes[0]?.peso ?? ternero.peso,
    });
  }
  for (const t of data.tratamientos) {
    events.push({ kind: "tratamiento", id: `trat-${t.id}`, fecha: t.fechaInicio, record: t });
  }
  for (const v of data.vacunas) {
    events.push({ kind: "vacuna", id: `vac-${v.id}`, fecha: v.fecha, record: v });
  }
  for (const p of data.pesajes) {
    events.push({ kind: "pesaje", id: `pes-${p.id}`, fecha: p.fecha, record: p });
  }
  for (const e of data.evaluaciones) {
    events.push({ kind: "evaluacion", id: `eval-${e.id}`, fecha: e.fecha, record: e });
  }
  return events.sort((a, b) => {
    const ta = parseFecha(a.fecha).getTime();
    const tb = parseFecha(b.fecha).getTime();
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
}

function groupEventsByDay(events: MobileEvent[]) {
  const groups: { key: string; label: string; events: MobileEvent[] }[] = [];
  for (const ev of events) {
    const d = parseFecha(ev.fecha);
    const key = Number.isNaN(d.getTime())
      ? "—"
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.events.push(ev);
    else
      groups.push({
        key,
        label: Number.isNaN(d.getTime()) ? "—" : fmtFechaCorta(ev.fecha),
        events: [ev],
      });
  }
  return groups;
}

// ── Shared bits ─────────────────────────────────────────────────

function BackHeader({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <header className="flex shrink-0 items-center border-b border-border bg-background px-2 py-2">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex h-10 items-center gap-0.5 rounded-lg px-2 text-[15px] font-medium text-foreground active:bg-muted"
      >
        <ChevronLeft size={20} strokeWidth={2.25} />
        {label}
      </button>
    </header>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
      {children}
    </p>
  );
}

function MiniField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/50 px-2 py-1.5">
      <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <p className="text-[12px] font-semibold text-foreground">{value}</p>
    </div>
  );
}

function InfoRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-3.5 py-3 ${
        last ? "" : "border-b border-border"
      }`}
    >
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="text-right text-[13px] font-semibold text-foreground">{value}</span>
    </div>
  );
}

function cardShell(kind: MobileEvent["kind"]) {
  switch (kind) {
    case "tratamiento":
      return { icon: Pill, cls: "bg-amber-100 text-amber-700" };
    case "evaluacion":
      return { icon: Activity, cls: "bg-pink-100 text-pink-700" };
    case "vacuna":
      return { icon: Syringe, cls: "bg-violet-100 text-violet-700" };
    case "pesaje":
      return { icon: Scale, cls: "bg-emerald-100 text-emerald-700" };
    default:
      return { icon: Activity, cls: "bg-emerald-100 text-emerald-700" };
  }
}

function MobileEventCard({
  event,
  onEdit,
}: {
  event: MobileEvent;
  onEdit: (target: ClinicalEditTarget) => void;
}) {
  const { icon: Icon, cls } = cardShell(event.kind);

  let title = "";
  let subtitle: string | null = null;
  let chip: { label: string; cls: string } | null = null;
  let editTarget: ClinicalEditTarget | null = null;
  let body: ReactNode = null;

  if (event.kind === "tratamiento") {
    const t = event.record;
    const enCurso = isActiveTratamiento(t);
    title = t.patologia || t.medicamento;
    subtitle = `${t.dosis} · ${t.via} · ${t.frecuencia}`;
    if (enCurso) chip = { label: "En curso", cls: "bg-amber-100 text-amber-800" };
    else if (t.resultado)
      chip = { label: t.resultado, cls: "bg-muted text-muted-foreground" };
    editTarget = { kind: "tratamiento", record: t };
  } else if (event.kind === "evaluacion") {
    const ev = event.record;
    const quick = ev.observaciones?.toLowerCase().includes("rápida");
    title = quick ? "Evaluación rápida" : "Evaluación clínica";
    const normal =
      ev.estadoGeneral === "Estable" &&
      ev.colorMucosas === "Rosado" &&
      ev.reflejoSuccion === "Normal" &&
      (!ev.heces || ev.heces === "Normales");
    body = (
      <>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <MiniField label="Mucosas" value={ev.colorMucosas} />
          <MiniField label="Reflejo" value={ev.reflejoSuccion} />
          <MiniField label="Heces" value={ev.heces ?? "—"} />
          {ev.temperatura !== undefined && (
            <MiniField label="Temp" value={`${ev.temperatura}°C`} />
          )}
        </div>
        <p
          className={`mt-2 flex items-center gap-1.5 text-[12px] font-semibold ${
            normal ? "text-emerald-700" : "text-amber-700"
          }`}
        >
          {normal ? <Check size={13} /> : <AlertTriangle size={13} />}
          {normal ? "Sin novedades" : ev.estadoGeneral}
        </p>
        {ev.observaciones && !quick && (
          <p className="mt-1 text-[11px] text-muted-foreground">{ev.observaciones}</p>
        )}
      </>
    );
    editTarget = { kind: "evaluacion", record: ev };
  } else if (event.kind === "vacuna") {
    const v = event.record;
    title = v.nombre;
    subtitle = `Lote ${v.lote || "—"}${
      v.proximaDosis ? ` · Próxima ${fmtFechaCorta(v.proximaDosis)}` : ""
    }`;
    editTarget = { kind: "vacuna", record: v };
  } else if (event.kind === "pesaje") {
    const p = event.record;
    title = `Pesaje · ${p.peso} kg`;
    subtitle = p.responsable ? `Registrado por ${p.responsable}` : null;
    editTarget = { kind: "pesaje", record: p };
  } else {
    title = "Ingreso a Guachera";
    subtitle = `Peso: ${event.peso || "—"} kg`;
  }

  const content = (
    <div className="flex items-start gap-2.5">
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${cls}`}
      >
        <Icon size={15} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <p className="text-[15px] font-semibold leading-tight text-foreground">
              {title}
            </p>
            {chip && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${chip.cls}`}
              >
                {chip.label}
              </span>
            )}
          </div>
          <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-muted-foreground">
            {fmtEventDate(event.fecha)}
          </span>
        </div>
        {subtitle && (
          <p className="mt-1 font-mono text-[12px] text-foreground/80">{subtitle}</p>
        )}
        {body}
      </div>
    </div>
  );

  if (!editTarget) {
    return (
      <div className="rounded-xl border border-border bg-card px-3.5 py-3">{content}</div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onEdit(editTarget)}
      aria-label={`Editar ${title}`}
      className="w-full rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors active:bg-muted/50"
    >
      {content}
    </button>
  );
}

// ── Detail screen ───────────────────────────────────────────────

interface MobileAnimalDetailProps {
  ternero: Ternero;
  data: ClinicalAnimalData;
  userNombre: string;
  exitingId: string | null;
  onBack: () => void;
  onOpenExit: (t: Ternero) => void;
  onRequestDeath: (t: Ternero) => void;
  onSaveAnimalEdits: (terneroId: string, edits: AnimalLocalEdits) => void;
  onOpenCreateEvent: (tipo: EventoTipo) => void;
  onOpenEditEvent: (target: ClinicalEditTarget) => void;
  onOpenAllEvents: () => void;
}

export function MobileAnimalDetail({
  ternero,
  data,
  userNombre,
  exitingId,
  onBack,
  onOpenExit,
  onRequestDeath,
  onSaveAnimalEdits,
  onOpenCreateEvent,
  onOpenEditEvent,
  onOpenAllEvents,
}: MobileAnimalDetailProps) {
  const [bannerOpen, setBannerOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const health = getHealthBadge(data.evaluaciones);
  const peso = getLatestPeso(data.pesajes) ?? (ternero.peso > 0 ? ternero.peso : null);
  const etapaMeta = ternero.etapaActual ? STAGE_META[ternero.etapaActual] : null;
  const activeTrat = getActiveTratamiento(data.tratamientos);
  const isActive = ternero.estadoPreparto === "INGRESADO";

  const events = useMemo(() => buildMobileEvents(data, ternero), [data, ternero]);
  const latestEvents = events.slice(0, 2);

  const caravanaLabel = ternero.caravana
    ? formatAnimalId(ternero.caravana)
    : formatAnimalId(ternero.senasaId);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-background">
      <BackHeader label="Animales" onBack={onBack} />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
        <div className="space-y-4">
          {/* ── Identidad ── */}
          <div>
            <SectionLabel>Caravana</SectionLabel>
            <p className="text-[40px] font-extrabold font-mono leading-none tracking-tight text-foreground">
              {caravanaLabel}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {etapaMeta && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${etapaMeta.cls}`}
                >
                  {etapaMeta.label}
                </span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  ternero.sexo === "M"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-pink-100 text-pink-800"
                }`}
              >
                {ternero.sexo === "M" ? "Macho" : "Hembra"}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${health.cls}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${health.dot}`} />
                {health.label}
              </span>
            </div>
          </div>

          {/* ── Tratamiento en curso ── */}
          {activeTrat && (
            <div className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50">
              <button
                type="button"
                aria-expanded={bannerOpen}
                onClick={() => setBannerOpen((v) => !v)}
                className="flex w-full items-center gap-3 px-3.5 py-3 text-left"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <Pill size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-amber-950">
                    Tratamiento en curso
                  </span>
                  <span className="block text-[12px] text-amber-900/80">
                    {activeTrat.patologia || activeTrat.motivo}
                    {activeTrat.medicamentos?.length
                      ? ` · ${activeTrat.medicamentos.length} fármacos`
                      : ""}
                    {activeTrat.fechaFin
                      ? ` · hasta ${formatDayMonth(activeTrat.fechaFin)}`
                      : " · sin fecha de fin"}
                  </span>
                </span>
                <ChevronRight
                  size={18}
                  className={`shrink-0 text-amber-800 transition-transform ${
                    bannerOpen ? "rotate-90" : ""
                  }`}
                />
              </button>

              {bannerOpen && (
                <div className="space-y-2 border-t border-amber-200 px-3.5 py-3 text-[12px] text-amber-950">
                  {activeTrat.medicamentos?.length ? (
                    activeTrat.medicamentos.map((m) => (
                      <div key={m.id}>
                        <p className="font-semibold">{m.medicamento}</p>
                        <p className="text-amber-900/80">
                          {[m.dosis, m.via, m.frecuencia, m.duracionDias ? `${m.duracionDias} días` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div>
                      <p className="font-semibold">{activeTrat.medicamento}</p>
                      <p className="text-amber-900/80">
                        {[activeTrat.dosis, activeTrat.via, activeTrat.frecuencia]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  )}
                  {activeTrat.motivo && (
                    <p className="text-amber-900/70">Motivo: {activeTrat.motivo}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Datos del animal ── */}
          <section>
            <SectionLabel>Datos del animal</SectionLabel>
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <InfoRow
                label="Botón"
                value={
                  ternero.botonIdentificatorio
                    ? `03201-${ternero.botonIdentificatorio}`
                    : "—"
                }
              />
              <InfoRow
                label="Nro. madre"
                value={ternero.vacaMadre ? formatAnimalId(ternero.vacaMadre) : "—"}
              />
              <InfoRow label="Sexo" value={ternero.sexo === "M" ? "Macho" : "Hembra"} />
              <InfoRow
                label="Ingreso guachera"
                value={
                  ternero.fechaIngresoGuachera
                    ? fmtFechaCorta(ternero.fechaIngresoGuachera)
                    : "—"
                }
              />
              <InfoRow label="Peso" value={peso ? `${peso} kg` : "—"} last />
            </div>
          </section>

          {/* ── Últimos eventos ── */}
          <section>
            <SectionLabel>Últimos eventos ({events.length})</SectionLabel>
            {events.length === 0 ? (
              <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
                Aún no hay eventos registrados para este animal.
              </div>
            ) : (
              <div className="space-y-2.5">
                {latestEvents.map((ev) => (
                  <MobileEventCard key={ev.id} event={ev} onEdit={onOpenEditEvent} />
                ))}
              </div>
            )}
            {events.length > latestEvents.length && (
              <button
                type="button"
                onClick={onOpenAllEvents}
                className="mt-2.5 w-full rounded-xl border border-foreground/30 bg-card px-4 py-3 text-sm font-semibold text-foreground active:bg-muted"
              >
                Ver los {events.length} eventos
              </button>
            )}
          </section>
        </div>
      </div>

      {/* ── Acciones fijas ── */}
      <footer className="flex shrink-0 items-center gap-2 border-t border-border bg-background px-4 py-3">
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          aria-label="Editar datos del animal"
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground active:bg-muted"
        >
          <Pencil size={18} />
        </button>
        <button
          type="button"
          disabled={!isActive}
          onClick={() => setAddOpen(true)}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[15px] font-semibold text-primary-foreground active:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Agregar evento
        </button>
      </footer>

      {/* ── Hoja: editar datos del animal ── */}
      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          className="max-h-[85vh] gap-0 overflow-y-auto rounded-t-2xl p-0"
        >
          <SheetHeader className="px-4 pb-2 pt-4">
            <SheetTitle className="font-serif text-lg">Editar datos del animal</SheetTitle>
          </SheetHeader>
          <AnimalEditForm
            ternero={ternero}
            onCancel={() => setEditOpen(false)}
            onSave={(edits) => {
              onSaveAnimalEdits(ternero.id, edits);
              setEditOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      {/* ── Hoja: agregar evento / acciones ── */}
      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          className="gap-0 rounded-t-2xl p-0"
        >
          <SheetHeader className="px-4 pb-2 pt-4">
            <SheetTitle className="font-serif text-lg">Agregar evento</SheetTitle>
          </SheetHeader>
          <div className="space-y-0.5 px-3 pb-5">
            {(
              [
                ["tratamiento", "Tratamiento / Protocolo", Pill],
                ["pesaje", "Pesaje", Scale],
                ["evaluacion", "Evaluación", Stethoscope],
              ] as const
            ).map(([tipo, label, Icon]) => (
              <button
                key={tipo}
                type="button"
                onClick={() => {
                  setAddOpen(false);
                  onOpenCreateEvent(tipo);
                }}
                className="flex h-12 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium text-foreground active:bg-muted"
              >
                <Icon size={16} className="text-muted-foreground" />
                {label}
              </button>
            ))}

            <div className="my-1.5 border-t border-border" />

            <button
              type="button"
              disabled={exitingId !== null}
              onClick={() => {
                setAddOpen(false);
                onOpenExit(ternero);
              }}
              className="flex h-12 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-primary disabled:cursor-not-allowed disabled:text-muted-foreground active:bg-muted"
            >
              <LogOut size={16} />
              {exitingId === ternero.id ? "Egresando..." : "Egresar"}
            </button>
            <button
              type="button"
              disabled={!isBackendId(ternero.id)}
              title={
                !isBackendId(ternero.id) ? "Requiere conexión con la base" : undefined
              }
              onClick={() => {
                setAddOpen(false);
                onRequestDeath(ternero);
              }}
              className="flex h-12 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium text-red-700 disabled:cursor-not-allowed disabled:text-muted-foreground active:bg-muted"
            >
              <AlertTriangle size={16} />
              Registrar muerte
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ── Edit form (same fields/behavior as the desktop inline form) ──

function AnimalEditForm({
  ternero,
  onCancel,
  onSave,
}: {
  ternero: Ternero;
  onCancel: () => void;
  onSave: (edits: AnimalLocalEdits) => void;
}) {
  const [caravana, setCaravana] = useState(ternero.caravana ?? "");
  const [botonIdentificatorio, setBotonIdentificatorio] = useState(
    ternero.botonIdentificatorio ?? ""
  );
  const [vacaMadre, setVacaMadre] = useState(ternero.vacaMadre ?? "");
  const [pesoInput, setPesoInput] = useState(
    ternero.peso > 0 ? String(ternero.peso) : ""
  );
  const [etapaActual, setEtapaActual] = useState<string>(ternero.etapaActual ?? "");
  const stageOptions = STAGE_ORDER[ternero.sexo] ?? [];

  function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = pesoInput.trim() ? parseFloat(pesoInput) : undefined;
    onSave({
      caravana: caravana.trim(),
      botonIdentificatorio: botonIdentificatorio.trim(),
      vacaMadre: vacaMadre.trim(),
      peso:
        parsed !== undefined && !Number.isNaN(parsed) && parsed > 0
          ? parsed
          : ternero.peso,
      etapaActual: etapaActual ? (etapaActual as EtapaGuachera) : undefined,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 px-4 pb-5">
      <div>
        <label htmlFor="mob-edit-caravana" className="mb-1 block text-[11px] text-muted-foreground">
          Caravana
        </label>
        <input
          id="mob-edit-caravana"
          value={caravana}
          onChange={(e) => setCaravana(e.target.value)}
          className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="mob-edit-boton" className="mb-1 block text-[11px] text-muted-foreground">
          Botón RFID
        </label>
        <input
          id="mob-edit-boton"
          value={botonIdentificatorio}
          onChange={(e) => setBotonIdentificatorio(e.target.value)}
          className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="mob-edit-madre" className="mb-1 block text-[11px] text-muted-foreground">
          Vaca madre
        </label>
        <input
          id="mob-edit-madre"
          value={vacaMadre}
          onChange={(e) => setVacaMadre(e.target.value)}
          className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mob-edit-peso" className="mb-1 block text-[11px] text-muted-foreground">
            Peso (kg)
          </label>
          <input
            id="mob-edit-peso"
            type="number"
            step="0.1"
            inputMode="decimal"
            value={pesoInput}
            onChange={(e) => setPesoInput(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="mob-edit-etapa" className="mb-1 block text-[11px] text-muted-foreground">
            Etapa
          </label>
          <select
            id="mob-edit-etapa"
            value={etapaActual}
            onChange={(e) => setEtapaActual(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-2.5 text-sm"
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
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 flex-1 rounded-xl border border-border text-sm font-semibold text-muted-foreground"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
        >
          Guardar datos
        </button>
      </div>
    </form>
  );
}

// ── All events screen ───────────────────────────────────────────

interface MobileAnimalEventsProps {
  ternero: Ternero;
  data: ClinicalAnimalData;
  onBack: () => void;
  onOpenEditEvent: (target: ClinicalEditTarget) => void;
}

export function MobileAnimalEvents({
  ternero,
  data,
  onBack,
  onOpenEditEvent,
}: MobileAnimalEventsProps) {
  const events = useMemo(() => buildMobileEvents(data, ternero), [data, ternero]);
  const groups = useMemo(() => groupEventsByDay(events), [events]);

  const caravanaLabel = ternero.caravana
    ? formatAnimalId(ternero.caravana)
    : formatAnimalId(ternero.senasaId);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-background">
      <BackHeader label={caravanaLabel} onBack={onBack} />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
        <SectionLabel>Eventos ({events.length})</SectionLabel>
        {events.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
            Aún no hay eventos registrados para este animal.
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.key}>
                <p className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {group.label}
                </p>
                <div className="space-y-2.5">
                  {group.events.map((ev) => (
                    <MobileEventCard key={ev.id} event={ev} onEdit={onOpenEditEvent} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
