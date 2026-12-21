import { useState } from "react";
import { Thermometer } from "lucide-react";
import type { MilkRecord, Toma } from "../adapters/milkApi.ts";
import { useMilkRecords } from "../hooks/useMilk.ts";

const TOMAS: { toma: Toma; label: string }[] = [
  { toma: "MANANA", label: "Mañana" },
  { toma: "TARDE", label: "Tarde" },
];

interface TomaFormProps {
  toma: Toma;
  label: string;
  record: MilkRecord | undefined;
  saving: boolean;
  onSave: (toma: Toma, input: { temperature: number; time: string; brix: number }) => Promise<boolean>;
}

const currentTime = (): string => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
};

function TomaForm({ toma, label, record, saving, onSave }: TomaFormProps) {
  const [editing, setEditing] = useState(false);
  const [temperature, setTemperature] = useState("");
  // A new record usually is taken right now, so the hora starts at the current time.
  const [time, setTime] = useState(currentTime);
  const [brix, setBrix] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const showForm = editing || !record;
  const id = `milk-${toma}`;

  const startEdit = () => {
    setTemperature(record ? String(record.temperature) : "");
    setTime(record?.time ?? currentTime());
    setBrix(record ? String(record.brix) : "");
    setLocalError(null);
    setEditing(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!time) return setLocalError("Indicá la hora.");
    const t = Number(temperature.replace(",", "."));
    const b = Number(brix.replace(",", "."));
    if (temperature.trim() === "" || Number.isNaN(t)) return setLocalError("Indicá la temperatura.");
    if (brix.trim() === "" || Number.isNaN(b)) return setLocalError("Indicá el Brix.");
    setLocalError(null);
    if (await onSave(toma, { temperature: t, time, brix: b })) setEditing(false);
  };

  const inputCls = "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground";

  return (
    <div className="min-w-0 rounded-lg border border-border bg-background p-3">
      <p className="mb-2 text-sm font-semibold text-foreground">{label}</p>
      {showForm ? (
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div className="grid grid-cols-3 gap-2">
            <label className="block text-xs text-muted-foreground" htmlFor={`${id}-temp`}>
              Temp. °C
              <input
                id={`${id}-temp`}
                className={inputCls}
                inputMode="decimal"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
              />
            </label>
            <label className="block text-xs text-muted-foreground" htmlFor={`${id}-time`}>
              Hora
              <input
                id={`${id}-time`}
                className={inputCls}
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <label className="block text-xs text-muted-foreground" htmlFor={`${id}-brix`}>
              Brix
              <input
                id={`${id}-brix`}
                className={inputCls}
                inputMode="decimal"
                value={brix}
                onChange={(e) => setBrix(e.target.value)}
              />
            </label>
          </div>
          {localError ? <p className="text-sm text-red-700">{localError}</p> : null}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-11 flex-1 rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60"
            >
              {saving ? "Guardando…" : "Guardar"}
            </button>
            {record ? (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-11 rounded-lg border border-border px-4 text-sm text-foreground"
              >
                Cancelar
              </button>
            ) : null}
          </div>
        </form>
      ) : (
        <div>
          <p className="font-mono text-sm text-foreground">
            {record.temperature} °C · {record.time} · Brix {record.brix}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Registró {record.recordedBy}</p>
          <button
            type="button"
            onClick={startEdit}
            aria-label={`Editar la toma de la ${label.toLowerCase()}`}
            className="mt-2 min-h-11 rounded-lg border border-border px-4 text-sm text-foreground"
          >
            Editar
          </button>
        </div>
      )}
    </div>
  );
}

/** Today's milk temperature, hour and Brix for each toma, saved on the server (spec 024 S9). */
export default function MilkTemperatureCard({ performedBy }: { performedBy: string }) {
  const milk = useMilkRecords(performedBy);
  return (
    <section aria-labelledby="milk-temp-title" className="mx-auto mb-5 max-w-5xl rounded-xl border border-border bg-card p-4 sm:p-5">
      <h3 id="milk-temp-title" className="mb-3 flex items-center gap-2 font-serif text-base text-foreground">
        <Thermometer size={16} aria-hidden="true" /> Temperatura de la leche de hoy
      </h3>
      <div role="status" aria-live="polite">
        {milk.error ? (
          <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{milk.error}</p>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {TOMAS.map(({ toma, label }) => (
          <TomaForm
            key={toma}
            toma={toma}
            label={label}
            record={milk.records[toma]}
            saving={milk.savingToma === toma}
            onSave={milk.save}
          />
        ))}
      </div>
    </section>
  );
}
