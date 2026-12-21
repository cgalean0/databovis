import { useId, useState, type FormEvent } from "react";
import { Pill } from "lucide-react";
import type { ProtocoloSanitario, TratamientoRecord, ViaMedicamento } from "../../../app/data/clinicalTypes";
import { buildProtocolTreatments, buildTreatment, validateTreatment, type TreatmentDraft, type TreatmentErrors } from "../domain/health.ts";
import { todayIso } from "../domain/rules.ts";
import { frequencyOptions } from "../../../utils/treatmentFrequency";

const VIAS: ViaMedicamento[] = ["IM", "IV", "SC", "Oral", "Tópico"];

const FIELD =
  "mt-1 w-full min-h-11 rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";
const LABEL = "font-mono text-xs uppercase tracking-widest text-muted-foreground";
const BUTTON =
  "inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const EMPTY: TreatmentDraft = { medicamento: "", dosis: "", via: "IM", frecuencia: "c/24h", duracionDias: "", motivo: "", observaciones: "" };

interface TreatmentFormProps {
  calfId: string;
  responsable: string;
  protocolos: ProtocoloSanitario[];
  /** Resolves when the server saved the records; rejects with the server's message otherwise. */
  onRecord: (records: TratamientoRecord[], message: string) => void | Promise<void>;
}

function newRecordId(): string {
  return `TRAT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Vet-only: apply a protocol or register one treatment for a Recría calf (R-13). */
export default function TreatmentForm({ calfId, responsable, protocolos, onRecord }: TreatmentFormProps) {
  const uid = useId();
  const [draft, setDraft] = useState<TreatmentDraft>(EMPTY);
  const [errors, setErrors] = useState<TreatmentErrors>({});
  const [protocoloId, setProtocoloId] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const ctx = () => ({ calfId, responsable, today: todayIso(), newId: newRecordId });
  const protocolo = protocolos.find((p) => p.id === protocoloId);

  function set<K extends keyof TreatmentDraft>(key: K, value: TreatmentDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  async function save(records: TratamientoRecord[], message: string): Promise<boolean> {
    setSaving(true);
    setSaveError(null);
    try {
      await onRecord(records, message);
      return true;
    } catch (error) {
      setSaveError(error instanceof Error && error.message ? error.message : "No se pudo guardar el tratamiento.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateTreatment(draft);
    setErrors(found);
    const first = (["medicamento", "dosis", "frecuencia", "duracionDias", "motivo"] as const).find((k) => found[k]);
    if (first) {
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    if (await save([buildTreatment(draft, ctx())], "Tratamiento registrado.")) setDraft(EMPTY);
  }

  async function applyProtocol() {
    if (!protocolo) return;
    if (await save(buildProtocolTreatments(protocolo, ctx()), `Protocolo “${protocolo.patologia}” aplicado.`)) {
      setProtocoloId("");
    }
  }

  const text = (key: "medicamento" | "dosis" | "motivo", label: string, placeholder: string) => (
    <div>
      <label htmlFor={`${uid}-${key}`} className={LABEL}>
        {label}
      </label>
      <input
        id={`${uid}-${key}`}
        name={key}
        type="text"
        autoComplete="off"
        spellCheck={key === "motivo"}
        value={draft[key]}
        placeholder={placeholder}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `${uid}-${key}-error` : undefined}
        className={`${FIELD} ${errors[key] ? "border-red-400" : "border-border"}`}
      />
      {errors[key] ? (
        <p id={`${uid}-${key}-error`} className="mt-1 text-sm text-red-700">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-4">
      {protocolos.length > 0 ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[14rem] flex-1">
            <label htmlFor={`${uid}-protocolo`} className={LABEL}>
              Protocolo
            </label>
            <select
              id={`${uid}-protocolo`}
              name="protocolo"
              value={protocoloId}
              onChange={(e) => setProtocoloId(e.target.value)}
              className={`${FIELD} border-border`}
            >
              <option value="">Elegí un protocolo…</option>
              {protocolos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.patologia} ({p.medicamentos.length} fármacos)
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={applyProtocol} disabled={!protocolo || saving} className={`${BUTTON} disabled:opacity-50`}>
            <Pill size={15} aria-hidden="true" />
            Aplicar protocolo
          </button>
        </div>
      ) : null}

      <form id="treatment-form" onSubmit={handleSubmit} noValidate className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {text("medicamento", "Medicamento", "Ej. Florfenicol 30%…")}
          {text("dosis", "Dosis", "Ej. 2 ml / 15 kg…")}
          <div>
            <label htmlFor={`${uid}-via`} className={LABEL}>
              Vía
            </label>
            <select
              id={`${uid}-via`}
              name="via"
              value={draft.via}
              onChange={(e) => set("via", e.target.value as ViaMedicamento)}
              className={`${FIELD} border-border`}
            >
              {VIAS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-frecuencia`} className={LABEL}>
              Frecuencia
            </label>
            <select
              id={`${uid}-frecuencia`}
              name="frecuencia"
              value={draft.frecuencia}
              onChange={(e) => set("frecuencia", e.target.value)}
              aria-invalid={errors.frecuencia ? true : undefined}
              aria-describedby={errors.frecuencia ? `${uid}-frecuencia-error` : undefined}
              className={`${FIELD} ${errors.frecuencia ? "border-red-400" : "border-border"}`}
            >
              {frequencyOptions(draft.frecuencia).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            {errors.frecuencia ? (
              <p id={`${uid}-frecuencia-error`} className="mt-1 text-sm text-red-700">
                {errors.frecuencia}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor={`${uid}-duracionDias`} className={LABEL}>
              Duración (días)
            </label>
            <input
              id={`${uid}-duracionDias`}
              name="duracionDias"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={draft.duracionDias}
              placeholder="Ej. 3"
              onChange={(e) => set("duracionDias", e.target.value)}
              aria-invalid={errors.duracionDias ? true : undefined}
              aria-describedby={errors.duracionDias ? `${uid}-duracionDias-error` : undefined}
              className={`${FIELD} ${errors.duracionDias ? "border-red-400" : "border-border"}`}
            />
            {errors.duracionDias ? (
              <p id={`${uid}-duracionDias-error`} className="mt-1 text-sm text-red-700">
                {errors.duracionDias}
              </p>
            ) : null}
          </div>
        </div>
        {text("motivo", "Motivo", "Ej. Neumonía…")}
        <div>
          <label htmlFor={`${uid}-obs`} className={LABEL}>
            Observaciones
          </label>
          <textarea
            id={`${uid}-obs`}
            name="observaciones"
            rows={2}
            value={draft.observaciones}
            onChange={(e) => set("observaciones", e.target.value)}
            className={`${FIELD} border-border`}
          />
        </div>
        {saveError ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {saveError}
          </p>
        ) : null}
        <button type="submit" disabled={saving} className={`${BUTTON} disabled:opacity-50`}>
          {saving ? "Guardando…" : "Registrar tratamiento"}
        </button>
      </form>
    </div>
  );
}
