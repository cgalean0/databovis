import { useId, useState, type FormEvent } from "react";
import { ClipboardCheck } from "lucide-react";
import { describeError, registerReading } from "../adapters/recriaApi.ts";
import { READING_SCORES, readingLabel, validateReadingScore } from "../domain/pens.ts";
import { ALERT, FIELD, LABEL, PRIMARY } from "./formStyles";

interface ReadingFormProps {
  penId: string;
  penName: string;
  performedBy: string;
  onSaved: (message: string) => void | Promise<void>;
}

/** Feed-bunk reading of one pen: 1 (vacío) to 5 (lleno) plus an optional note (R-08). */
export default function ReadingForm({ penId, penName, performedBy, onSaved }: ReadingFormProps) {
  const uid = useId();
  const [score, setScore] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const invalid = validateReadingScore(score);
    setScoreError(invalid);
    setServerError(null);
    if (invalid || score === null) {
      document.getElementById(`${uid}-1`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const trimmed = note.trim();
      await registerReading(penId, { score, ...(trimmed ? { note: trimmed } : {}), performedBy });
      setScore(null);
      setNote("");
      await onSaved(`Lectura registrada en ${penName}.`);
    } catch (e) {
      setServerError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <fieldset aria-describedby={scoreError ? `${uid}-error` : undefined}>
        <legend className={LABEL}>Lectura del comedero (1 vacío – 5 lleno)</legend>
        <div className="mt-1 grid grid-cols-5 gap-2">
          {READING_SCORES.map((value) => (
            <div key={value}>
              <input
                id={`${uid}-${value}`}
                type="radio"
                name={`${uid}-score`}
                value={value}
                checked={score === value}
                onChange={() => {
                  setScore(value);
                  setScoreError(null);
                }}
                className="peer sr-only"
              />
              <label
                htmlFor={`${uid}-${value}`}
                className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-lg border border-border px-1 text-center text-xs touch-manipulation hover:bg-muted peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
              >
                <span className="text-base font-bold tabular-nums">{value}</span>
                <span>{readingLabel(value)}</span>
              </label>
            </div>
          ))}
        </div>
        {scoreError ? (
          <p id={`${uid}-error`} className="mt-1 text-sm text-red-700">
            {scoreError}
          </p>
        ) : null}
      </fieldset>
      <div>
        <label htmlFor={`${uid}-note`} className={LABEL}>
          Observación (opcional)
        </label>
        <textarea
          id={`${uid}-note`}
          name="note"
          rows={2}
          autoComplete="off"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={`${FIELD} border-border`}
        />
      </div>
      {serverError ? (
        <p role="alert" className={ALERT}>
          {serverError}
        </p>
      ) : null}
      <button type="submit" disabled={saving} className={`${PRIMARY} min-h-14 w-full justify-center text-[17px]`}>
        <ClipboardCheck size={15} aria-hidden="true" />
        {saving ? "Registrando…" : "Registrar lectura"}
      </button>
    </form>
  );
}
