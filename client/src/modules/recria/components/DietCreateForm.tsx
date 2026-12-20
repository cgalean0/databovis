import { useId, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { createDiet, describeError } from "../adapters/recriaApi.ts";
import { parseKg, validateDiet } from "../domain/pens.ts";
import type { DietErrors } from "../domain/types.ts";
import { ALERT, FIELD, LABEL, PRIMARY } from "./formStyles";

interface DietCreateFormProps {
  performedBy: string;
  onSaved: (message: string) => void | Promise<void>;
}

/** New diet: name and kg per animal per day (R-05); the vet registers them. */
export default function DietCreateForm({ performedBy, onSaved }: DietCreateFormProps) {
  const uid = useId();
  const [name, setName] = useState("");
  const [kg, setKg] = useState("");
  const [errors, setErrors] = useState<DietErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const found = validateDiet({ name, kgPerAnimalPerDay: kg });
    setErrors(found);
    setServerError(null);
    const kgValue = parseKg(kg);
    if (Object.keys(found).length > 0 || kgValue === null) {
      document.getElementById(`${uid}-${found.name ? "name" : "kg"}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      await createDiet({ name: name.trim(), kgPerAnimalPerDay: kgValue, performedBy });
      const created = name.trim();
      setName("");
      setKg("");
      await onSaved(`Dieta “${created}” creada.`);
    } catch (e) {
      setServerError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-name`} className={LABEL}>Nombre de la dieta</label>
          <input
            id={`${uid}-name`}
            name="name"
            type="text"
            autoComplete="off"
            placeholder="Ej.: Recría inicial…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? `${uid}-name-error` : undefined}
            className={`${FIELD} ${errors.name ? "border-red-400" : "border-border"}`}
          />
          {errors.name ? <p id={`${uid}-name-error`} className="mt-1 text-sm text-red-700">{errors.name}</p> : null}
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
            placeholder="Ej.: 4…"
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            aria-invalid={errors.kgPerAnimalPerDay ? true : undefined}
            aria-describedby={errors.kgPerAnimalPerDay ? `${uid}-kg-error` : undefined}
            className={`${FIELD} ${errors.kgPerAnimalPerDay ? "border-red-400" : "border-border"}`}
          />
          {errors.kgPerAnimalPerDay ? (
            <p id={`${uid}-kg-error`} className="mt-1 text-sm text-red-700">{errors.kgPerAnimalPerDay}</p>
          ) : null}
        </div>
      </div>
      {serverError ? <p role="alert" className={ALERT}>{serverError}</p> : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <Plus size={15} aria-hidden="true" />
        {saving ? "Creando…" : "Crear dieta"}
      </button>
    </form>
  );
}
