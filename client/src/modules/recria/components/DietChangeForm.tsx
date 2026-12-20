import { useId, useState, type FormEvent } from "react";
import { Wheat } from "lucide-react";
import { changePenDiet, describeError } from "../adapters/recriaApi.ts";
import { kgLabel, parseKg, validateDietChange } from "../domain/pens.ts";
import type { Diet, DietChangeErrors, Pen } from "../domain/types.ts";
import { ALERT, FIELD, LABEL, PRIMARY } from "./formStyles";

interface DietChangeFormProps {
  pen: Pen;
  diets: Diet[];
  performedBy: string;
  onSaved: (message: string) => void | Promise<void>;
}

/** Assigns or changes the diet and kg of a pen; the reason is required once the pen has a diet (R-07). */
export default function DietChangeForm({ pen, diets, performedBy, onSaved }: DietChangeFormProps) {
  const uid = useId();
  const hadDiet = pen.diet !== null;
  const [dietId, setDietId] = useState(pen.diet?.id ?? "");
  const [kg, setKg] = useState(pen.kgPerAnimalPerDay == null ? "" : String(pen.kgPerAnimalPerDay).replace(".", ","));
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<DietChangeErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /** Picking a diet suggests its kg; the vet can still adjust them by hand. */
  function pickDiet(id: string) {
    setDietId(id);
    const diet = diets.find((d) => d.id === id);
    if (diet) setKg(String(diet.kgPerAnimalPerDay).replace(".", ","));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const found = validateDietChange({ dietId, kgPerAnimalPerDay: kg, reason }, hadDiet);
    setErrors(found);
    setServerError(null);
    const kgValue = parseKg(kg);
    if (Object.keys(found).length > 0 || kgValue === null) {
      const first = found.dietId ? "diet" : found.kgPerAnimalPerDay ? "kg" : "reason";
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      await changePenDiet(pen.id, { dietId, kgPerAnimalPerDay: kgValue, reason: reason.trim(), performedBy });
      setReason("");
      await onSaved(`Ración de ${pen.name} actualizada a ${kgLabel(kgValue)} por animal por día.`);
    } catch (e) {
      setServerError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  const err = (field: keyof DietChangeErrors) =>
    errors[field] ? (
      <p id={`${uid}-${field}-error`} className="mt-1 text-sm text-red-700">
        {errors[field]}
      </p>
    ) : null;
  const describedBy = (field: keyof DietChangeErrors) => (errors[field] ? `${uid}-${field}-error` : undefined);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-diet`} className={LABEL}>Dieta</label>
          <select
            id={`${uid}-diet`}
            name="dietId"
            value={dietId}
            onChange={(e) => pickDiet(e.target.value)}
            aria-invalid={errors.dietId ? true : undefined}
            aria-describedby={describedBy("dietId")}
            className={`${FIELD} ${errors.dietId ? "border-red-400" : "border-border"}`}
          >
            <option value="">Elegí una dieta…</option>
            {diets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          {err("dietId")}
        </div>
        <div>
          <label htmlFor={`${uid}-kg`} className={LABEL}>Kg por animal por día</label>
          <input
            id={`${uid}-kg`}
            name="kgPerAnimalPerDay"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            placeholder="Ej.: 4,5…"
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            aria-invalid={errors.kgPerAnimalPerDay ? true : undefined}
            aria-describedby={describedBy("kgPerAnimalPerDay")}
            className={`${FIELD} ${errors.kgPerAnimalPerDay ? "border-red-400" : "border-border"}`}
          />
          {err("kgPerAnimalPerDay")}
        </div>
      </div>
      <div>
        <label htmlFor={`${uid}-reason`} className={LABEL}>
          Motivo del cambio{hadDiet ? "" : " (opcional en la primera asignación)"}
        </label>
        <input
          id={`${uid}-reason`}
          name="reason"
          type="text"
          autoComplete="off"
          placeholder="Ej.: comederos vacíos…"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          aria-invalid={errors.reason ? true : undefined}
          aria-describedby={describedBy("reason")}
          className={`${FIELD} ${errors.reason ? "border-red-400" : "border-border"}`}
        />
        {err("reason")}
      </div>
      {serverError ? <p role="alert" className={ALERT}>{serverError}</p> : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <Wheat size={15} aria-hidden="true" />
        {saving ? "Guardando…" : hadDiet ? "Cambiar ración" : "Asignar dieta"}
      </button>
    </form>
  );
}
