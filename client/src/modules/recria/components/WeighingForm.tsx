import { useId, useState, type FormEvent } from "react";
import { Scale } from "lucide-react";
import { describeError, registerWeighing } from "../adapters/recriaApi.ts";
import { parseWeight, todayIso, validateWeighing } from "../domain/rules.ts";
import type { WeighingErrors } from "../domain/types.ts";

interface WeighingFormProps {
  calfId: string;
  performedBy: string;
  /** Date (yyyy-mm-dd) of the calf's last weighing, to require a later one. */
  lastWeighedOn: string | null;
  onSaved: (message: string) => void | Promise<void>;
}

const FIELD =
  "mt-1 w-full min-h-11 rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";

/** "Registrar pesaje": validates like the server (R-13) and shows server errors verbatim. */
export default function WeighingForm({ calfId, performedBy, lastWeighedOn, onSaved }: WeighingFormProps) {
  const uid = useId();
  const weightId = `${uid}-weight`;
  const dateId = `${uid}-date`;
  const [weightKg, setWeightKg] = useState("");
  const [weighedOn, setWeighedOn] = useState(() => todayIso());
  const [errors, setErrors] = useState<WeighingErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const found = validateWeighing({ weightKg, weighedOn }, { today: todayIso(), lastWeighedOn });
    setErrors(found);
    setServerError(null);
    const weight = parseWeight(weightKg);
    if (Object.keys(found).length > 0 || weight === null) {
      const firstInvalid = found.weightKg ? weightId : dateId;
      document.getElementById(firstInvalid)?.focus();
      return;
    }
    setSaving(true);
    try {
      await registerWeighing(calfId, { weighedOn, weightKg: weight, performedBy });
      setWeightKg("");
      await onSaved("Pesaje registrado.");
    } catch (e) {
      setServerError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form id="weighing-form" onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={weightId} className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Peso (kg)
          </label>
          <input
            id={weightId}
            name="weightKg"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            placeholder="Ej.: 95,5…"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            aria-invalid={errors.weightKg ? true : undefined}
            aria-describedby={errors.weightKg ? `${weightId}-error` : undefined}
            className={`${FIELD} ${errors.weightKg ? "border-red-400" : "border-border"}`}
          />
          {errors.weightKg ? (
            <p id={`${weightId}-error`} className="mt-1 text-sm text-red-700">
              {errors.weightKg}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor={dateId} className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Fecha del pesaje
          </label>
          <input
            id={dateId}
            name="weighedOn"
            type="date"
            autoComplete="off"
            value={weighedOn}
            max={todayIso()}
            onChange={(e) => setWeighedOn(e.target.value)}
            aria-invalid={errors.weighedOn ? true : undefined}
            aria-describedby={errors.weighedOn ? `${dateId}-error` : undefined}
            className={`${FIELD} ${errors.weighedOn ? "border-red-400" : "border-border"}`}
          />
          {errors.weighedOn ? (
            <p id={`${dateId}-error`} className="mt-1 text-sm text-red-700">
              {errors.weighedOn}
            </p>
          ) : null}
        </div>
      </div>
      {serverError ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={saving}
        className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[17px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Scale size={15} aria-hidden="true" />
        {saving ? "Registrando…" : "Registrar pesaje"}
      </button>
    </form>
  );
}
