import { useId, useState, type FormEvent } from "react";
import { Siren } from "lucide-react";
import CalfLookup from "../../../components/ui/CalfLookup";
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
  /** The calf is already chosen (its own screen): no lookup, the alert goes to this calf. */
  fixedCalfId?: string;
  /** Heading shown inside the form card (used with `fixedCalfId`). */
  title?: string;
}

/** "Avisar ternero enfermo": calf (typed by its last digits, spec 023 S7) + symptoms + optional note; validates like the server (R-02). */
export default function AlertForm({ calves, loading, loadError, performedBy, onSaved, fixedCalfId, title }: AlertFormProps) {
  const uid = useId();
  const calfId = `${uid}-calf`;
  const noteId = `${uid}-note`;
  const symptomsId = `${uid}-symptoms`;
  const [pickedCalf, setCalf] = useState("");
  const calf = fixedCalfId ?? pickedCalf;
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<AlertErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Remounts the lookup after a sent alert, so the next calf starts from an empty number.
  const [lookupKey, setLookupKey] = useState(0);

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
      setLookupKey((key) => key + 1);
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
      {title ? <h3 className="font-semibold text-foreground">{title}</h3> : null}
      {fixedCalfId ? null : (
      <div>
        <CalfLookup
          key={lookupKey}
          calves={calves}
          loading={loading}
          selectedId={calf}
          onSelect={setCalf}
          inputId={calfId}
          error={errors.calfId}
        />
        {loadError ? (
          <p role="alert" className={`mt-2 ${ALERT_BOX}`}>
            {loadError}
          </p>
        ) : null}
        {!loading && !loadError && calves.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">No hay terneros en tu área.</p>
        ) : null}
      </div>
      )}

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
      <button type="submit" disabled={saving} className={`${PRIMARY} min-h-14 w-full justify-center text-[17px]`}>
        <Siren size={15} aria-hidden="true" />
        {saving ? "Enviando…" : "Avisar al veterinario"}
      </button>
    </form>
  );
}
