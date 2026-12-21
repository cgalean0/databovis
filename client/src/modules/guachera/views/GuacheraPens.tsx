import { useId, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, MoveRight } from "lucide-react";
import type { Ternero } from "../../../types";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { assignCalfToPen, createGuacheraPen, describePenError } from "../adapters/pensApi.ts";
import {
  PEN_CAPACITY,
  PEN_KIND_LABEL,
  assignableCalves,
  penOf,
  validatePenName,
  weekOfLife,
  weekRangeLabel,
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
  loading: boolean;
  error: string | null;
  /** Calves currently in guachera. */
  calves: Ternero[];
  performedBy: string;
  onChanged: () => void | Promise<void>;
  onRetry: () => void;
}

/** "Corrales" (spec 024 S3): pens of males and of females in transition, created by the vet, 12 animals each. */
export default function GuacheraPens({ pens, loading, error, calves, performedBy, onChanged, onRetry }: GuacheraPensProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
        calves={calves}
        performedBy={performedBy}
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

      <CreatePenForm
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

function CreatePenForm({ performedBy, onCreated }: { performedBy: string; onCreated: (pen: GuacheraPen) => Promise<void> }) {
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
    const invalid = validatePenName(name);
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
  calves: Ternero[];
  performedBy: string;
  message: string | null;
  onBack: () => void;
  onChanged: (message: string) => Promise<void>;
}

function PenDetail({ pen, pens, calves, performedBy, message, onBack, onChanged }: PenDetailProps) {
  const members = useMemo(
    () => pen.calfIds.map((id) => calves.find((c) => c.id === id)).filter((c): c is Ternero => Boolean(c)),
    [pen.calfIds, calves],
  );
  const pg = usePagination(members);
  const full = pen.animals >= PEN_CAPACITY;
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
        <h3 id="pen-members" className={LABEL}>
          Animales del corral
        </h3>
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
                others={others}
                performedBy={performedBy}
                onChanged={onChanged}
              />
            ))}
          </ul>
        )}
        <Pagination page={pg} onPageChange={pg.setPage} label="animales del corral" />
      </section>
    </div>
  );
}

function calfLabel(calf: Ternero): string {
  return calf.caravana || calf.senasaId || calf.id;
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
  const [calfId, setCalfId] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const options = assignableCalves(calves, pen).sort(
    (a, b) => weekOfLife(a.fechaNacimiento) - weekOfLife(b.fechaNacimiento),
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setServerError(null);
    if (!calfId) {
      setError("Elegí el animal.");
      document.getElementById(uid)?.focus();
      return;
    }
    setError(undefined);
    setSaving(true);
    try {
      await assignCalfToPen(calfId, pen.id, performedBy);
      const calf = calves.find((c) => c.id === calfId);
      setCalfId("");
      await onChanged(`${calf ? calfLabel(calf) : "Animal"} agregado a ${pen.name}.`);
    } catch (e) {
      setServerError(describePenError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border bg-card p-4 space-y-3">
      <label className="block" htmlFor={uid}>
        <span className={LABEL}>Agregar un animal</span>
      </label>
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No hay {pen.kind === "MACHOS" ? "machos" : "hembras"} en guachera para agregar.
        </p>
      ) : (
        <>
          <select
            id={uid}
            name="calfId"
            value={calfId}
            onChange={(e) => setCalfId(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${uid}-error` : undefined}
            className={FIELD}
          >
            <option value="">Elegí un animal…</option>
            {options.map((calf) => {
              const current = penOf(pens, calf.id);
              return (
                <option key={calf.id} value={calf.id}>
                  {calfLabel(calf)} · Semana {weekOfLife(calf.fechaNacimiento)}
                  {current ? ` · en ${current.name}` : " · sin corral"}
                </option>
              );
            })}
          </select>
          {error ? (
            <span id={`${uid}-error`} className="block text-sm text-red-700">
              {error}
            </span>
          ) : null}
          {serverError ? <p role="alert" className={ALERT}>{serverError}</p> : null}
          <button type="submit" disabled={saving} className={PRIMARY}>
            <Plus size={15} aria-hidden="true" />
            {saving ? "Agregando…" : "Agregar al corral"}
          </button>
        </>
      )}
    </form>
  );
}

function MemberRow({
  calf,
  others,
  performedBy,
  onChanged,
}: {
  calf: Ternero;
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
      <div className="min-w-0">
        <p className="whitespace-nowrap font-mono text-lg font-bold">{calfLabel(calf)}</p>
        <p className="text-sm text-muted-foreground">Semana {weekOfLife(calf.fechaNacimiento)}</p>
      </div>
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
