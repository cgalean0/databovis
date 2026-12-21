import { useId, useState, type FormEvent } from "react";
import { CalendarClock, LogOut, Syringe } from "lucide-react";
import type { Ternero } from "../../../types";
import type { ViaMedicamento } from "../../../app/data/clinicalTypes";
import { nextClinicalId, useClinicalLocalStore } from "../../../hooks/useClinicalLocalStore";
import { SINGLE_DOSE, TREATMENT_FREQUENCIES } from "../../../utils/treatmentFrequency";
import { animalNumber } from "../../../utils/ids";
import { applyGroupEvent, describePenError } from "../adapters/pensApi";
import type { FeedingDelays } from "../hooks/useMilk";
import {
  PEN_EVENTS,
  isNewProtocol,
  penTreatmentRecords,
  protocolFromDraft,
  underEightWeeks,
  type PenEventKind,
  type TreatmentDraft,
} from "../domain/penEvents";
import FeedingDelayDialog from "./FeedingDelayDialog";

const FIELD =
  "mt-1 w-full min-h-11 rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";
const LABEL = "font-mono text-xs uppercase tracking-widest text-muted-foreground";
const PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const SECONDARY =
  "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold touch-manipulation hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const ALERT = "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700";
const WARN = "rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900";
const VIAS: ViaMedicamento[] = ["IM", "SC", "IV", "Oral", "Tópico"];
const ICON: Record<PenEventKind, typeof Syringe> = { tratamiento: Syringe, atraso: CalendarClock, egresar: LogOut };

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function todayInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Start of a treatment: the chosen day at the current time (today) or at 08:00 (an earlier day). */
function startOf(date: string): { startIso: string; startDate: string } {
  const now = new Date();
  const [y, m, d] = date.split("-").map(Number);
  const isToday = date === todayInput();
  const start = new Date(y, m - 1, d, isToday ? now.getHours() : 8, isToday ? now.getMinutes() : 0);
  return { startIso: start.toISOString(), startDate: date };
}

interface PenEventPanelProps {
  /** Calves of the pen; the event goes to the selected ones. */
  members: readonly Ternero[];
  selectedIds: string[];
  performedBy: string;
  feedingDelays: FeedingDelays;
  onDone: (message: string) => Promise<void>;
}

/** "Aplicar evento" on a pen (feature 026 S10): treatment, feeding delay or exit for the selected calves. */
export default function PenEventPanel({ members, selectedIds, performedBy, feedingDelays, onDone }: PenEventPanelProps) {
  const [kind, setKind] = useState<PenEventKind | null>(null);
  const count = selectedIds.length;
  const noun = count === 1 ? "animal" : "animales";

  return (
    <section aria-labelledby="pen-event-title" className="space-y-3 rounded-xl border bg-card p-4">
      <h3 id="pen-event-title" className="font-semibold">
        Aplicar evento · {count} {count === 1 ? "animal seleccionado" : "animales seleccionados"}
      </h3>
      {count === 0 ? (
        <p className="text-sm text-muted-foreground">Seleccioná animales del corral, o todo el corral, para aplicarles un evento.</p>
      ) : (
        <div role="group" aria-label="Evento" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {PEN_EVENTS.map((event) => {
            const Icon = ICON[event.kind];
            const active = kind === event.kind;
            return (
              <button
                key={event.kind}
                type="button"
                aria-pressed={active}
                onClick={() => setKind(active ? null : event.kind)}
                className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 text-left text-sm font-semibold touch-manipulation focus-visible:outline-2 focus-visible:outline-ring ${
                  active ? "border-primary bg-primary/10" : "bg-background hover:bg-muted"
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                {event.label}
              </button>
            );
          })}
        </div>
      )}

      {count > 0 && kind === "tratamiento" ? (
        <TreatmentEvent selectedIds={selectedIds} noun={noun} performedBy={performedBy} onDone={onDone} />
      ) : null}
      {count > 0 && kind === "egresar" ? (
        <ExitEvent members={members} selectedIds={selectedIds} noun={noun} performedBy={performedBy} onDone={onDone} />
      ) : null}
      {count > 0 && kind === "atraso" ? (
        <DelayEvent
          selectedIds={selectedIds}
          noun={noun}
          feedingDelays={feedingDelays}
          onClose={() => setKind(null)}
          onDone={onDone}
        />
      ) : null}
    </section>
  );
}

const EMPTY_DRAFT: TreatmentDraft = {
  name: "",
  medicamento: "",
  dosis: "",
  via: "IM",
  frecuencia: SINGLE_DOSE,
  duracionDias: 1,
};

/** A Clínica protocol or a new treatment, applied to each selected calf; a new one may join Clínica. */
function TreatmentEvent({
  selectedIds,
  noun,
  performedBy,
  onDone,
}: {
  selectedIds: string[];
  noun: string;
  performedBy: string;
  onDone: (message: string) => Promise<void>;
}) {
  const uid = useId();
  const store = useClinicalLocalStore(performedBy);
  const [source, setSource] = useState<"clinica" | "nuevo">(store.protocolos.length > 0 ? "clinica" : "nuevo");
  const [protocolId, setProtocolId] = useState("");
  const [draft, setDraft] = useState<TreatmentDraft>(EMPTY_DRAFT);
  const [date, setDate] = useState(todayInput());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // After applying a new treatment the vet decides whether Clínica keeps it (feature 026 L2).
  const [offer, setOffer] = useState<{ protocol: ReturnType<typeof protocolFromDraft>; message: string } | null>(null);

  const set = <K extends keyof TreatmentDraft>(key: K, value: TreatmentDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  function validate(): string | null {
    if (source === "clinica") return protocolId ? null : "Elegí un protocolo de Clínica.";
    if (!draft.name.trim()) return "Indicá qué se aplica, por ejemplo «Pulgas».";
    if (!draft.medicamento.trim()) return "Indicá el medicamento.";
    if (!draft.dosis.trim()) return "Indicá la dosis.";
    if (!Number.isInteger(draft.duracionDias) || draft.duracionDias < 1) return "La duración debe ser de al menos 1 día.";
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const invalid = validate();
    setError(invalid);
    if (invalid) return;
    const chosen = store.protocolos.find((p) => p.id === protocolId);
    const typed = source === "nuevo" ? protocolFromDraft(draft, () => nextClinicalId("PROT")) : null;
    const protocol = chosen ?? typed;
    if (!protocol) return;
    const records = penTreatmentRecords(protocol, selectedIds, startOf(date), performedBy, () => nextClinicalId("TRT")).map(
      (r) => (typed ? { ...r, protocoloId: undefined } : r),
    );
    setSaving(true);
    let applied = 0;
    try {
      // One treatment per calf: each one gets its own doses in "Tratamientos de hoy".
      for (const record of records) {
        await store.addTratamientos(record.terneroId, [record]);
        applied += 1;
      }
      const n = records.length;
      const message = `«${protocol.patologia}» aplicado a ${n} ${n === 1 ? "animal" : "animales"}.`;
      if (typed && isNewProtocol(typed.patologia, store.protocolos)) {
        setOffer({ protocol: typed, message });
      } else {
        await onDone(message);
      }
    } catch (e) {
      setError(
        `${describePenError(e)}${applied > 0 ? ` Se aplicó a ${applied} de ${records.length}; revisá el resto antes de reintentar.` : ""}`,
      );
    } finally {
      setSaving(false);
    }
  }

  if (offer) {
    return (
      <div role="alertdialog" aria-labelledby={`${uid}-offer`} className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
        <p id={`${uid}-offer`}>
          {offer.message} «{offer.protocol.patologia}» no está en Clínica. ¿Querés guardarlo como protocolo?
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={PRIMARY}
            onClick={async () => {
              store.upsertProtocolo(offer.protocol);
              await onDone(`${offer.message} «${offer.protocol.patologia}» quedó guardado en Clínica.`);
            }}
          >
            Guardar en Clínica
          </button>
          <button type="button" className={SECONDARY} onClick={() => void onDone(offer.message)}>
            No guardar
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Tratamiento</legend>
        {(
          [
            ["clinica", "Protocolo de Clínica"],
            ["nuevo", "Tratamiento nuevo"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold touch-manipulation ${
              source === value ? "border-primary bg-primary/10" : ""
            }`}
          >
            <input
              type="radio"
              name="treatmentSource"
              value={value}
              checked={source === value}
              onChange={() => {
                setSource(value);
                setError(null);
              }}
            />
            {label}
          </label>
        ))}
      </fieldset>

      {source === "clinica" ? (
        store.protocolos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Clínica todavía no tiene protocolos. Cargá un tratamiento nuevo.</p>
        ) : (
          <label className="block">
            <span className={LABEL}>Protocolo</span>
            <select name="protocol" value={protocolId} onChange={(e) => setProtocolId(e.target.value)} className={FIELD}>
              <option value="">Elegí un protocolo…</option>
              {store.protocolos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.patologia} · {p.medicamentos.map((m) => m.medicamento).join(", ")}
                </option>
              ))}
            </select>
          </label>
        )
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className={LABEL}>Qué se aplica</span>
            <input
              name="name"
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              maxLength={80}
              autoComplete="off"
              placeholder="Ej.: Pulgas, Desparasitación…"
              className={FIELD}
            />
          </label>
          <label className="block">
            <span className={LABEL}>Medicamento</span>
            <input name="drug" value={draft.medicamento} onChange={(e) => set("medicamento", e.target.value)} autoComplete="off" className={FIELD} />
          </label>
          <label className="block">
            <span className={LABEL}>Dosis</span>
            <input name="dose" value={draft.dosis} onChange={(e) => set("dosis", e.target.value)} autoComplete="off" placeholder="Ej.: 2 ml" className={FIELD} />
          </label>
          <label className="block">
            <span className={LABEL}>Vía</span>
            <select name="route" value={draft.via} onChange={(e) => set("via", e.target.value as ViaMedicamento)} className={FIELD}>
              {VIAS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>Frecuencia</span>
            <select name="frequency" value={draft.frecuencia} onChange={(e) => set("frecuencia", e.target.value)} className={FIELD}>
              {TREATMENT_FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>Duración (días)</span>
            <input
              type="number"
              name="days"
              min={1}
              inputMode="numeric"
              value={draft.duracionDias}
              onChange={(e) => set("duracionDias", Number(e.target.value))}
              className={FIELD}
            />
          </label>
        </div>
      )}

      <label className="block sm:max-w-xs">
        <span className={LABEL}>Fecha de inicio</span>
        <input type="date" name="startDate" value={date} max={todayInput()} onChange={(e) => setDate(e.target.value)} className={FIELD} />
      </label>
      {error ? <p role="alert" className={ALERT}>{error}</p> : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <Syringe size={15} aria-hidden="true" />
        {saving ? "Aplicando…" : `Aplicar a ${selectedIds.length} ${noun}`}
      </button>
    </form>
  );
}

/** Exit (= weaning) of the selected calves; those under 8 weeks need the vet's confirmation. */
function ExitEvent({
  members,
  selectedIds,
  noun,
  performedBy,
  onDone,
}: {
  members: readonly Ternero[];
  selectedIds: string[];
  noun: string;
  performedBy: string;
  onDone: (message: string) => Promise<void>;
}) {
  const [date, setDate] = useState(todayInput());
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const young = underEightWeeks(members, selectedIds);
  const count = selectedIds.length;

  async function send() {
    setSaving(true);
    setError(null);
    try {
      const today = todayInput();
      await applyGroupEvent({
        type: "EGRESAR",
        calfIds: selectedIds,
        appliedAt: date && date !== today ? `${date}T08:00:00` : undefined,
        performedBy,
        ...(young.length > 0 ? { confirmUnderAge: true } : {}),
      });
      setConfirming(false);
      await onDone(`${count} ${count === 1 ? "animal egresado" : "animales egresados"} de Guachera.`);
    } catch (e) {
      setError(describePenError(e));
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!saving) setConfirming(true);
      }}
      noValidate
      className="space-y-3"
    >
      <label className="block sm:max-w-xs">
        <span className={LABEL}>Fecha de egreso</span>
        <input
          type="date"
          name="exitDate"
          value={date}
          max={todayInput()}
          onChange={(e) => {
            setDate(e.target.value);
            setConfirming(false);
          }}
          className={FIELD}
        />
      </label>
      {error ? <p role="alert" className={ALERT}>{error}</p> : null}
      {confirming ? (
        <div role="alertdialog" aria-labelledby="exit-warning" className={`${WARN} space-y-3`}>
          <div id="exit-warning" className="space-y-1">
            {young.length > 0 ? (
              <p className="font-semibold">
                {young.length === 1
                  ? `${animalNumber(young[0])} tiene menos de 8 semanas en Guachera.`
                  : `${young.map((c) => animalNumber(c)).join(", ")} tienen menos de 8 semanas en Guachera.`}
              </p>
            ) : null}
            <p>
              Van a egresar {count} {noun} de Guachera y pasan a Recría. Esto no se puede deshacer.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={saving} onClick={() => void send()} className={PRIMARY}>
              {saving ? "Egresando…" : young.length > 0 ? `Egresar igual a ${count} ${noun}` : `Confirmar egreso de ${count} ${noun}`}
            </button>
            <button type="button" disabled={saving} onClick={() => setConfirming(false)} className={SECONDARY}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="submit" className={PRIMARY}>
          <LogOut size={15} aria-hidden="true" />
          Egresar {count} {noun}
        </button>
      )}
    </form>
  );
}

/** One feeding delay for every selected calf, through the panel's delays so the milk order follows. */
function DelayEvent({
  selectedIds,
  noun,
  feedingDelays,
  onClose,
  onDone,
}: {
  selectedIds: string[];
  noun: string;
  feedingDelays: FeedingDelays;
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  // Start from the delay most selected calves already have.
  const tally = new Map<number, number>();
  for (const id of selectedIds) {
    const w = feedingDelays.delays[id] ?? 0;
    tally.set(w, (tally.get(w) ?? 0) + 1);
  }
  const initial = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;

  return (
    <FeedingDelayDialog
      open
      target={`${selectedIds.length} ${noun}`}
      initialWeeks={initial}
      saving={saving}
      error={feedingDelays.error}
      onClose={onClose}
      onSave={async (weeks) => {
        setSaving(true);
        try {
          for (const id of selectedIds) {
            if (!(await feedingDelays.setDelay(id, weeks))) return false;
          }
          await onDone(
            weeks === 0
              ? `Sin atraso de alimentación para ${selectedIds.length} ${noun}.`
              : `Atraso de ${weeks} ${weeks === 1 ? "semana" : "semanas"} para ${selectedIds.length} ${noun}.`,
          );
          return true;
        } finally {
          setSaving(false);
        }
      }}
    />
  );
}
