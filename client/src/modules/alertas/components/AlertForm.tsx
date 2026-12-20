import { useId, useState, type FormEvent } from "react";
import { Siren } from "lucide-react";
import { formatAnimalId } from "../../../utils/ids";
import { createAlert, describeError } from "../adapters/alertsApi.ts";
import { MAX_NOTE_LENGTH, SYMPTOMS, validateAlert } from "../domain/rules.ts";
import type { AlertCalf, AlertErrors, Symptom } from "../domain/types.ts";
import { ALERT_BOX, FIELD, LABEL, PRIMARY } from "./formStyles.ts";

interface AlertFormProps {
  calves: AlertCalf[];
  loading: boolean;
  /** Error loading the calf list. */
  loadError: string | null;
  performedBy: string;
  onSaved: (message: string) => void | Promise<void>;
}

/** "Avisar ternero enfermo": calf + symptoms + optional note; validates like the server (R-02). */
export default function AlertForm({ calves, loading, loadError, performedBy, onSaved }: AlertFormProps) {
  const uid = useId();
  const calfId = `${uid}-calf`;
  const noteId = `${uid}-note`;
  const symptomsId = `${uid}-symptoms`;
  const [calf, setCalf] = useState("");
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<AlertErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggle(code: Symptom) {
    setSymptoms((current) => (current.includes(code) ? current.filter((s) => s !== code) : [...current, code]));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const found = validateAlert({ calfId: calf, symptoms, note });
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length > 0) {
      const target = found.calfId ? calfId : found.symptoms ? `${symptomsId}-first` : noteId;
      document.getElementById(target)?.focus();
      return;
    }
    setSaving(true);
    try {
      await createAlert({ calfId: calf, symptoms, note, performedBy });
      setCalf("");
      setSymptoms([]);
      setNote("");
      await onSaved("Alerta enviada. El veterinario ya la puede ver.");
    } catch (e) {
      setServerError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <label htmlFor={calfId} className={LABEL}>
          Ternero
        </label>
        <select
          id={calfId}
          name="calfId"
          value={calf}
          onChange={(e) => setCalf(e.target.value)}
          aria-invalid={errors.calfId ? true : undefined}
          aria-describedby={errors.calfId ? `${calfId}-error` : undefined}
          className={`${FIELD} ${errors.calfId ? "border-red-400" : "border-border"}`}
        >
          <option value="">{loading ? "Cargando terneros…" : "Elegí el ternero…"}</option>
          {calves.map((c) => (
            <option key={c.id} value={c.id}>
              {c.caravana || formatAnimalId(c.senasaId)} · SENASA {formatAnimalId(c.senasaId)}
            </option>
          ))}
        </select>
        {errors.calfId ? (
          <p id={`${calfId}-error`} className="mt-1 text-sm text-red-700">
            {errors.calfId}
          </p>
        ) : null}
        {loadError ? (
          <p role="alert" className={`mt-2 ${ALERT_BOX}`}>
            {loadError}
          </p>
        ) : null}
        {!loading && !loadError && calves.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">No hay terneros en tu área.</p>
        ) : null}
      </div>

      <fieldset
        aria-describedby={errors.symptoms ? `${symptomsId}-error` : undefined}
        className="min-w-0"
      >
        <legend className={LABEL}>Síntomas</legend>
        <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SYMPTOMS.map((s, index) => (
            <label
              key={s.code}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm touch-manipulation has-[:checked]:border-primary has-[:checked]:bg-primary/5 ${
                errors.symptoms ? "border-red-400" : "border-border"
              }`}
            >
              <input
                id={index === 0 ? `${symptomsId}-first` : undefined}
                type="checkbox"
                name="symptoms"
                value={s.code}
                checked={symptoms.includes(s.code)}
                onChange={() => toggle(s.code)}
                className="size-4 flex-shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              <span className="min-w-0 break-words">{s.label}</span>
            </label>
          ))}
        </div>
        {errors.symptoms ? (
          <p id={`${symptomsId}-error`} className="mt-1 text-sm text-red-700">
            {errors.symptoms}
          </p>
        ) : null}
      </fieldset>

      <div>
        <label htmlFor={noteId} className={LABEL}>
          Observación{symptoms.includes("OTRO") ? "" : " (opcional)"}
        </label>
        <textarea
          id={noteId}
          name="note"
          rows={3}
          autoComplete="off"
          placeholder="Ej.: no quiso la mamadera de la mañana…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={errors.note ? `${noteId}-error` : undefined}
          className={`${FIELD} ${errors.note ? "border-red-400" : "border-border"}`}
        />
        <p className="mt-1 text-xs tabular-nums text-muted-foreground">
          {note.trim().length}/{MAX_NOTE_LENGTH}
        </p>
        {errors.note ? (
          <p id={`${noteId}-error`} className="mt-1 text-sm text-red-700">
            {errors.note}
          </p>
        ) : null}
      </div>

      {serverError ? (
        <p role="alert" className={ALERT_BOX}>
          {serverError}
        </p>
      ) : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <Siren size={15} aria-hidden="true" />
        {saving ? "Enviando…" : "Avisar al veterinario"}
      </button>
    </form>
  );
}
