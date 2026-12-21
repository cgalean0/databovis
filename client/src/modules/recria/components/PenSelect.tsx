import type { Pen } from "../domain/types.ts";
import { FIELD, LABEL } from "./formStyles";

interface PenSelectProps {
  id: string;
  label: string;
  pens: Pen[];
  value: string;
  onChange: (penId: string) => void;
  /** Pen the animal is already in; it is not offered as a destination. */
  excludeId?: string | null;
  error?: string;
}

/** Labelled pen picker ("Corral 1" … "Corral 12"). */
export default function PenSelect({ id, label, pens, value, onChange, excludeId, error }: PenSelectProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <select
        id={id}
        name="penId"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${FIELD} ${error ? "border-red-400" : "border-border"}`}
      >
        <option value="">Elegí un corral…</option>
        {pens
          .filter((p) => p.id !== excludeId)
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
      </select>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
