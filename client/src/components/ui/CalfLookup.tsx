import { useId, useState } from "react";
import { Check } from "lucide-react";
import AnimalNumber from "./AnimalNumber";
import {
  MIN_LOOKUP_DIGITS,
  lookupCalves,
  lookupMessage,
  sexLabel,
  type CalfSex,
  type LookupCalf,
} from "../../utils/calfLookup";

interface CalfLookupProps<T extends LookupCalf> {
  /** Calves of the peón's area; the lookup never lists them all. */
  calves: readonly T[];
  loading: boolean;
  selectedId: string;
  onSelect: (id: string) => void;
  /** id of the digits input, so a form can focus it on a validation error. */
  inputId?: string;
  /** Validation error from the form (e.g. "Elegí el ternero"). */
  error?: string;
}

const FIELD =
  "mt-1 w-full min-h-12 rounded-lg border bg-background px-3 py-2 font-mono text-lg tracking-widest tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";
const LABEL = "font-mono text-xs uppercase tracking-widest text-muted-foreground";
/** Each sex keeps its color whether picked or not, so it is recognized at a glance; the pick adds a dark border and a check. */
const SEX_OPTION =
  "flex min-h-[52px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-2 border-transparent px-3 text-[17px] font-semibold text-foreground touch-manipulation opacity-70 has-[:checked]:border-foreground has-[:checked]:opacity-100 has-[:checked]:shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring";
const SEX_COLOR: Record<CalfSex, string> = { M: "bg-macho", H: "bg-hembra" };
const CANDIDATE =
  "flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";


/**
 * "Número del ternero" (spec 023 S7): the peón types the last digits of the
 * caravana and picks Macho/Hembra; one match is shown to confirm, several are
 * listed, and a wrong number or sex is explained.
 */
export default function CalfLookup<T extends LookupCalf>({
  calves,
  loading,
  selectedId,
  onSelect,
  inputId,
  error,
}: CalfLookupProps<T>) {
  const uid = useId();
  const digitsId = inputId ?? `${uid}-digits`;
  const hintId = `${uid}-hint`;
  const errorId = `${uid}-error`;
  const [digits, setDigits] = useState("");
  const [sex, setSex] = useState<CalfSex | null>(null);

  const selected = calves.find((calf) => calf.id === selectedId) ?? null;
  const result = lookupCalves(calves, digits, sex);
  const message = lookupMessage(result);
  const candidates = result.kind === "one" ? [result.calf] : result.kind === "many" ? result.calves : [];

  function changeDigits(value: string) {
    setDigits(value);
    if (selectedId) onSelect("");
  }

  function changeSex(value: CalfSex) {
    setSex(value);
    if (selectedId) onSelect("");
  }

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={digitsId} className={LABEL}>
          Número del ternero
        </label>
        <input
          id={digitsId}
          name="calfDigits"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          placeholder="Ej.: 0123"
          value={digits}
          onChange={(e) => changeDigits(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          className={`${FIELD} ${error ? "border-red-400" : "border-border"}`}
        />
        <p id={hintId} className="mt-1 text-sm text-muted-foreground">
          Escribí los últimos {MIN_LOOKUP_DIGITS} dígitos o más de la caravana.
        </p>
      </div>

      <fieldset className="min-w-0">
        <legend className={LABEL}>Sexo</legend>
        <div className="mt-1 flex gap-2">
          {(["M", "H"] as const).map((value) => (
            <label key={value} className={`${SEX_OPTION} ${SEX_COLOR[value]}`}>
              <input
                type="radio"
                name={`${uid}-sex`}
                value={value}
                checked={sex === value}
                onChange={() => changeSex(value)}
                className="sr-only"
              />
              {sex === value ? <Check size={18} aria-hidden="true" /> : null}
              {sexLabel(value)}
            </label>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite">
        {loading && calves.length === 0 ? (
          <p className="text-sm text-muted-foreground">Cargando terneros…</p>
        ) : selected ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-primary bg-primary/5 px-3 py-2">
            <p className="min-w-0">
              <AnimalNumber animal={selected} className="block" />
              <span className="text-sm text-muted-foreground">{sexLabel(selected.sex)} · elegido</span>
            </p>
            <button
              type="button"
              onClick={() => onSelect("")}
              className="min-h-11 rounded-lg border border-border px-3 text-sm font-semibold touch-manipulation hover:bg-muted"
            >
              Cambiar
            </button>
          </div>
        ) : candidates.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {candidates.length === 1 ? "¿Es este ternero?" : `Hay ${candidates.length} terneros con esos dígitos. Elegí uno:`}
            </p>
            {candidates.map((calf) => (
              <button
                key={calf.id}
                type="button"
                onClick={() => onSelect(calf.id)}
                className={`${CANDIDATE} border-border bg-card hover:bg-muted`}
              >
                <span className="min-w-0">
                  <AnimalNumber animal={calf} className="block" />
                  <span className="text-sm text-muted-foreground">{sexLabel(calf.sex)}</span>
                </span>
                <span className="text-sm font-semibold text-primary">{candidates.length === 1 ? "Sí, es este" : "Elegir"}</span>
              </button>
            ))}
          </div>
        ) : message ? (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">{message}</p>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
