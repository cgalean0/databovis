import { animalNumber } from "../../../utils/ids";
import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, MoveRight, X } from "lucide-react";
import type { Ternero } from "../../../types";
import CalfLookup from "../../../components/ui/CalfLookup";
import AnimalNumber from "../../../components/ui/AnimalNumber";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import {
  assignCalfToPen,
  assignCalvesToPen,
  createGuacheraPen,
  describePenError,
  resolveReturn,
  type GuacheraReturn,
} from "../adapters/pensApi.ts";
import { weanedCalfIds, type GroupEvent } from "../domain/groupEvents.ts";
import type { FeedingDelays } from "../hooks/useMilk";
import PenEventPanel from "../components/PenEventPanel";
import {
  PEN_CAPACITY,
  PEN_KIND_LABEL,
  addToBatch,
  assignableCalves,
  freePlaces,
  penOf,
  readPenDraft,
  validatePenName,
  weekOfLife,
  weekRangeLabel,
  writePenDraft,
  type GuacheraPen,
  type PenKind,
} from "../domain/pens.ts";

const FIELD =
  "mt-1 w-full min-h-11 rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";
const LABEL = "font-mono text-xs uppercase tracking-widest text-muted-foreground";
const PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const ALERT = "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700";
const KINDS: PenKind[] = ["MACHOS", "TRANSICION"];

interface GuacheraPensProps {
  pens: GuacheraPen[];
  groupEvents: GroupEvent[];
  /** Calves recría rejected, back in guachera (S5). */
  returns: GuacheraReturn[];
  loading: boolean;
  error: string | null;
  /** Calves currently in guachera. */
  calves: Ternero[];
  performedBy: string;
  /** The panel's feeding delays: a pen's delay event updates the milk order (feature 026 S10). */
  feedingDelays: FeedingDelays;
  onChanged: () => void | Promise<void>;
  onRetry: () => void;
}

/** "Corrales" (spec 024 S3): pens of males and of females in transition, created by the vet, 12 animals each. */
export default function GuacheraPens({
  pens,
  groupEvents,
  returns,
  loading,
  error,
  calves,
  performedBy,
  feedingDelays,
  onChanged,
  onRetry,
}: GuacheraPensProps) {
  // Fix: the open pen survives looking something up in another section.
  const [selectedId, setSelectedId] = useState<string | null>(() => readPenDraft().openPenId);
  useEffect(() => {
    writePenDraft({ ...readPenDraft(), openPenId: selectedId });
  }, [selectedId]);
  const [message, setMessage] = useState<string | null>(null);
  const selected = pens.find((p) => p.id === selectedId) ?? null;

  async function changed(text: string) {
    setMessage(text);
    await onChanged();
  }

  if (selected) {
    return (
      <PenDetail
        pen={selected}
        pens={pens}
        groupEvents={groupEvents}
        calves={calves}
        performedBy={performedBy}
        feedingDelays={feedingDelays}
        message={message}
        onBack={() => {
          setMessage(null);
          setSelectedId(null);
        }}
        onChanged={changed}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold">Corrales</h2>
        <p className="text-sm text-muted-foreground">
          Grupos de hasta {PEN_CAPACITY} animales de la misma semana: machos en corral y hembras en transición.
        </p>
      </header>

      {message ? (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}

      <ReturnedCalves returns={returns} pens={pens} calves={calves} performedBy={performedBy} onChanged={changed} />

      <CreatePenForm
        pens={pens}
        performedBy={performedBy}
        onCreated={async (pen) => {
          await changed(`Corral "${pen.name}" creado.`);
        }}
      />

      {error ? (
        <div role="alert" className={ALERT}>
          No pudimos cargar los corrales. {error}{" "}
          <button type="button" onClick={onRetry} className="font-semibold underline">
            Reintentar ahora
          </button>
        </div>
      ) : null}

      {loading ? <p className="text-sm text-muted-foreground">Cargando corrales…</p> : null}

      {KINDS.map((kind) => {
        const ofKind = pens.filter((p) => p.kind === kind);
        return (
          <section key={kind} aria-labelledby={`pens-${kind}`} className="space-y-3">
            <h3 id={`pens-${kind}`} className={LABEL}>
              {PEN_KIND_LABEL[kind]} · {ofKind.length} {ofKind.length === 1 ? "corral" : "corrales"}
            </h3>
            {!loading && ofKind.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
                Todavía no hay corrales de {kind === "MACHOS" ? "machos" : "transición"}. Creá uno arriba.
              </p>
            ) : null}
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ofKind.map((pen) => {
                const members = calves.filter((c) => pen.calfIds.includes(c.id));
                const full = pen.animals >= PEN_CAPACITY;
                return (
                  <li key={pen.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setMessage(null);
                        setSelectedId(pen.id);
                      }}
                      className="w-full min-h-11 rounded-xl border bg-card p-4 text-left hover:bg-muted/50 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold">{pen.name}</span>
                        <span className={`font-mono text-sm tabular-nums ${full ? "text-amber-700" : ""}`}>
                          {pen.animals}/{PEN_CAPACITY}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {weekRangeLabel(members)}
                        {full ? " · Completo" : ""}
                      </span>
                      <span
                        aria-hidden="true"
                        className="mt-3 block h-1.5 overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${(pen.animals / PEN_CAPACITY) * 100}%` }}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function CreatePenForm({
  pens,
  performedBy,
  onCreated,
}: {
  pens: GuacheraPen[];
  performedBy: string;
  onCreated: (pen: GuacheraPen) => Promise<void>;
}) {
  const uid = useId();
  const [kind, setKind] = useState<PenKind>("MACHOS");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setServerError(null);
    const invalid = validatePenName(name, pens);
    setError(invalid ?? undefined);
    if (invalid) {
      document.getElementById(`${uid}-name`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const pen = await createGuacheraPen(kind, name, performedBy);
      setName("");
      await onCreated(pen);
    } catch (e) {
      setServerError(describePenError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border bg-card p-4 space-y-3">
      <h3 className="font-semibold">Nuevo corral</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <label className="block">
          <span className={LABEL}>Tipo</span>
          <select
            name="penKind"
            value={kind}
            onChange={(e) => setKind(e.target.value as PenKind)}
            className={FIELD}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {PEN_KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={LABEL}>Nombre</span>
          <input
            id={`${uid}-name`}
            name="penName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            autoComplete="off"
            placeholder="Ej.: Machos semana 3…"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${uid}-error` : undefined}
            className={FIELD}
          />
          {error ? (
            <span id={`${uid}-error`} className="mt-1 block text-sm text-red-700">
              {error}
            </span>
          ) : null}
        </label>
      </div>
      {serverError ? <p role="alert" className={ALERT}>{serverError}</p> : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <Plus size={15} aria-hidden="true" />
        {saving ? "Creando…" : "Crear corral"}
      </button>
    </form>
  );
}

interface PenDetailProps {
  pen: GuacheraPen;
  pens: GuacheraPen[];
  groupEvents: GroupEvent[];
  calves: Ternero[];
  performedBy: string;
  feedingDelays: FeedingDelays;
  message: string | null;
  onBack: () => void;
  onChanged: (message: string) => Promise<void>;
}

function PenDetail({ pen, pens, groupEvents, calves, performedBy, feedingDelays, message, onBack, onChanged }: PenDetailProps) {
  const members = useMemo(
    () => pen.calfIds.map((id) => calves.find((c) => c.id === id)).filter((c): c is Ternero => Boolean(c)),
    [pen.calfIds, calves],
  );
  const pg = usePagination(members);
  const full = pen.animals >= PEN_CAPACITY;
  const weaned = useMemo(() => weanedCalfIds(groupEvents), [groupEvents]);
  // S4: the vet picks some animals of the pen, or all of them, for one group event.
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const pickedIds = members.filter((c) => picked.has(c.id)).map((c) => c.id);
  const allPicked = members.length > 0 && pickedIds.length === members.length;
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const others = pens.filter((p) => p.kind === pen.kind && p.id !== pen.id);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold touch-manipulation"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Volver a corrales
      </button>
      <header>
        <p className={LABEL}>{PEN_KIND_LABEL[pen.kind]}</p>
        <h2 className="text-2xl font-bold">{pen.name}</h2>
        <p className="text-sm text-muted-foreground">
          {pen.animals}/{PEN_CAPACITY} animales · {weekRangeLabel(members)}
        </p>
      </header>

      {message ? (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}

      {full ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          El corral está completo ({PEN_CAPACITY} animales).
        </p>
      ) : (
        <AddCalfForm pen={pen} pens={pens} calves={calves} performedBy={performedBy} onChanged={onChanged} />
      )}

      <section aria-labelledby="pen-members" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="pen-members" className={LABEL}>
            Animales del corral
          </h3>
          {members.length > 0 ? (
            <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold touch-manipulation">
              <input
                type="checkbox"
                name="pickAll"
                checked={allPicked}
                onChange={() => setPicked(allPicked ? new Set() : new Set(members.map((c) => c.id)))}
                className="size-5"
              />
              Seleccionar todo el corral
            </label>
          ) : null}
        </div>
        {members.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
            El corral no tiene animales todavía.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {pg.items.map((calf) => (
              <MemberRow
                key={calf.id}
                calf={calf}
                picked={picked.has(calf.id)}
                weaned={weaned.has(calf.id)}
                onToggle={() => toggle(calf.id)}
                others={others}
                performedBy={performedBy}
                onChanged={onChanged}
              />
            ))}
          </ul>
        )}
        <Pagination page={pg} onPageChange={pg.setPage} label="animales del corral" />
      </section>

      {members.length > 0 ? (
        <PenEventPanel
          members={members}
          selectedIds={pickedIds}
          performedBy={performedBy}
          feedingDelays={feedingDelays}
          onDone={async (text) => {
            setPicked(new Set());
            await onChanged(text);
          }}
        />
      ) : null}
    </div>
  );
}

function calfLabel(calf: Ternero): string {
  return animalNumber(calf);
}

function AddCalfForm({
  pen,
  pens,
  calves,
  performedBy,
  onChanged,
}: {
  pen: GuacheraPen;
  pens: GuacheraPen[];
  calves: Ternero[];
  performedBy: string;
  onChanged: (message: string) => Promise<void>;
}) {
  const uid = useId();
  // Fix: the vet finds several calves, one search each, and adds them all with one click.
  // Kept per pen while the vet goes elsewhere and comes back (fix); cleared once added.
  const [kept, setBatch] = useState<string[]>(() => readPenDraft().batches[pen.id] ?? []);
  useEffect(() => {
    const draft = readPenDraft();
    writePenDraft({ ...draft, batches: { ...draft.batches, [pen.id]: kept } });
  }, [kept, pen.id]);
  const [error, setError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lookupKey, setLookupKey] = useState(0);
  // A kept calf that meanwhile left Guachera or went into this pen is not listed.
  const eligible = useMemo(() => assignableCalves(calves, pen), [calves, pen]);
  const batch = useMemo(() => kept.filter((id) => eligible.some((c) => c.id === id)), [kept, eligible]);
  // Same candidates as before (pen's sex, not already in it), found by number (feature 026 S9),
  // minus the ones already in the list.
  const options = useMemo(
    () =>
      eligible
        .filter((calf) => !batch.includes(calf.id))
        .map((calf) => ({
          id: calf.id,
          senasaId: calf.senasaId ?? calf.botonIdentificatorio,
          caravana: calf.caravana || null,
          sex: calf.sexo,
        })),
    [eligible, batch],
  );
  const room = freePlaces(pen);
  const count = batch.length;
  const noun = count === 1 ? "animal" : "animales";

  function pick(id: string) {
    const next = addToBatch(batch, id, pen);
    setBatch(next.ids);
    setError(next.error ?? undefined);
    setServerError(null);
    // A fresh, empty search for the next number.
    setLookupKey((k) => k + 1);
    requestAnimationFrame(() => document.getElementById(uid)?.focus());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setServerError(null);
    if (count === 0) {
      setError("Buscá el animal por su número y elegilo.");
      document.getElementById(uid)?.focus();
      return;
    }
    setError(undefined);
    setSaving(true);
    try {
      await assignCalvesToPen(pen.id, batch, performedBy);
      const only = count === 1 ? calves.find((c) => c.id === batch[0]) : undefined;
      setBatch([]);
      setLookupKey((k) => k + 1);
      await onChanged(
        only ? `${calfLabel(only)} agregado a ${pen.name}.` : `${count} animales agregados a ${pen.name}.`,
      );
    } catch (e) {
      setServerError(describePenError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border bg-card p-4 space-y-3">
      <p className={LABEL}>
        Agregar animales por su número · {room === 1 ? "queda 1 lugar" : `quedan ${room} lugares`}
      </p>
      {options.length === 0 && count === 0 ? (
        <p className="text-sm text-muted-foreground">
          No hay {pen.kind === "MACHOS" ? "machos" : "hembras"} en guachera para agregar.
        </p>
      ) : (
        <>
          {count < room ? (
            <CalfLookup
              key={lookupKey}
              calves={options}
              loading={false}
              selectedId=""
              onSelect={pick}
              inputId={uid}
              error={error}
            />
          ) : (
            <p className="text-sm text-muted-foreground">La lista ya completa los lugares libres del corral.</p>
          )}
          {count > 0 ? (
            <ul aria-label="Animales para agregar" className="space-y-2">
              {batch.map((id) => {
                const calf = calves.find((c) => c.id === id);
                const current = penOf(pens, id);
                return (
                  <li key={id} className="flex min-h-12 items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2">
                    <div className="min-w-0">
                      {calf ? <AnimalNumber animal={calf} /> : null}
                      <p className="text-sm text-muted-foreground">
                        {calf ? `Semana ${weekOfLife(calf.fechaNacimiento)}` : ""}
                        {current ? ` · ahora en ${current.name}` : " · sin corral"}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Quitar ${calf ? animalNumber(calf) : "animal"} de la lista`}
                      onClick={() => {
                        setBatch((prev) => prev.filter((x) => x !== id));
                        setError(undefined);
                      }}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border touch-manipulation hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {count >= room && error ? <p role="alert" className={ALERT}>{error}</p> : null}
          {serverError ? <p role="alert" className={ALERT}>{serverError}</p> : null}
          <button type="submit" disabled={saving} className={PRIMARY}>
            <Plus size={15} aria-hidden="true" />
            {saving ? "Agregando…" : count > 0 ? `Agregar ${count} ${noun} al corral` : "Agregar al corral"}
          </button>
        </>
      )}
    </form>
  );
}

function MemberRow({
  calf,
  picked,
  weaned,
  onToggle,
  others,
  performedBy,
  onChanged,
}: {
  calf: Ternero;
  picked: boolean;
  weaned: boolean;
  onToggle: () => void;
  others: GuacheraPen[];
  performedBy: string;
  onChanged: (message: string) => Promise<void>;
}) {
  const uid = useId();
  const [target, setTarget] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const available = others.filter((p) => p.animals < PEN_CAPACITY);

  async function move(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !target) return;
    setServerError(null);
    setSaving(true);
    try {
      await assignCalfToPen(calf.id, target, performedBy);
      const to = others.find((p) => p.id === target);
      setTarget("");
      await onChanged(`${calfLabel(calf)} movido a ${to?.name ?? "otro corral"}.`);
    } catch (e) {
      setServerError(describePenError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
      <label className="flex min-h-11 min-w-0 items-center gap-3 touch-manipulation">
        <input type="checkbox" name="pickCalf" checked={picked} onChange={onToggle} className="size-5 shrink-0" />
        <span className="min-w-0">
          <span className="block font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap">{calfLabel(calf)}</span>
          <span className="block text-sm text-muted-foreground">
            Semana {weekOfLife(calf.fechaNacimiento)}
            {weaned ? ` · ${calf.sexo === "H" ? "Deslechada" : "Deslechado"}` : ""}
          </span>
        </span>
      </label>
      {available.length > 0 ? (
        <form onSubmit={move} className="flex flex-wrap items-end gap-2">
          <label htmlFor={uid} className="sr-only">
            Mover {calfLabel(calf)} a
          </label>
          <select
            id={uid}
            name="targetPen"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="min-h-11 rounded-lg border bg-background px-3 text-base sm:text-sm"
          >
            <option value="">Mover a…</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.animals}/{PEN_CAPACITY})
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={saving || !target}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg border px-3 text-sm font-semibold disabled:opacity-60 touch-manipulation"
          >
            <MoveRight size={15} aria-hidden="true" />
            {saving ? "Moviendo…" : "Mover"}
          </button>
        </form>
      ) : null}
      {serverError ? <p role="alert" className={ALERT}>{serverError}</p> : null}
    </li>
  );
}

/** S5: calves recría rejected, with the reason; the guachera vet sends each to a pen or takes it off the list. */
function ReturnedCalves({
  returns,
  pens,
  calves,
  performedBy,
  onChanged,
}: {
  returns: GuacheraReturn[];
  pens: GuacheraPen[];
  calves: Ternero[];
  performedBy: string;
  onChanged: (message: string) => Promise<void>;
}) {
  if (returns.length === 0) return null;
  return (
    <section aria-labelledby="returned-title" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
      <h3 id="returned-title" className="font-semibold text-amber-900">
        Devueltos por Recría · {returns.length}
      </h3>
      <ul className="space-y-3">
        {returns.map((r) => (
          <ReturnedRow
            key={r.calfId}
            item={r}
            calf={calves.find((c) => c.id === r.calfId) ?? null}
            pens={pens}
            performedBy={performedBy}
            onChanged={onChanged}
          />
        ))}
      </ul>
    </section>
  );
}

function ReturnedRow({
  item,
  calf,
  pens,
  performedBy,
  onChanged,
}: {
  item: GuacheraReturn;
  calf: Ternero | null;
  pens: GuacheraPen[];
  performedBy: string;
  onChanged: (message: string) => Promise<void>;
}) {
  const uid = useId();
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const name = calf ? calfLabel(calf) : item.calfId;
  const kind: PenKind | null = calf ? (calf.sexo === "H" ? "TRANSICION" : "MACHOS") : null;
  const options = pens.filter((p) => p.kind === kind && p.animals < PEN_CAPACITY);

  async function run(action: () => Promise<unknown>, done: string) {
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      await action();
      await onChanged(done);
    } catch (e) {
      setError(describePenError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="space-y-2 rounded-lg border border-amber-200 bg-card p-3">
      <div>
        <p className="whitespace-nowrap font-mono text-lg font-bold">{name}</p>
        <p className="text-sm">
          <span className="font-semibold">Motivo:</span> {item.reason}
        </p>
        <p className="text-xs text-muted-foreground">
          Rechazado por {item.rejectedBy} · {new Date(item.rejectedAt).toLocaleDateString("es-AR")}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        {options.length > 0 ? (
          <>
            <label htmlFor={uid} className="sr-only">
              Mandar {name} a un corral
            </label>
            <select
              id={uid}
              name="returnPen"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="min-h-11 rounded-lg border bg-background px-3 text-base sm:text-sm"
            >
              <option value="">Mandar a corral…</option>
              {options.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.animals}/{PEN_CAPACITY})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={saving || !target}
              onClick={() =>
                void run(
                  () => assignCalfToPen(item.calfId, target, performedBy),
                  `${name} va a ${options.find((p) => p.id === target)?.name ?? "el corral"}.`,
                )
              }
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border px-3 text-sm font-semibold disabled:opacity-60 touch-manipulation"
            >
              <MoveRight size={15} aria-hidden="true" /> Mandar
            </button>
          </>
        ) : null}
        <button
          type="button"
          disabled={saving}
          onClick={() => void run(() => resolveReturn(item.calfId, performedBy), `${name} quedó en Guachera sin corral.`)}
          className="inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-semibold disabled:opacity-60 touch-manipulation"
        >
          Dejar sin corral
        </button>
      </div>
      {error ? <p role="alert" className={ALERT}>{error}</p> : null}
    </li>
  );
}
