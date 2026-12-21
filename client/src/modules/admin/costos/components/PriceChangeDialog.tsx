import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../app/components/ui/dialog";
import { errorMessage } from "../hooks/useCostSettings";
import { parseAmount } from "../views/presenters";

export const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-red-400";
export const primaryButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors";
export const secondaryButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50 transition-colors";

export interface PriceChangeInput {
  value: number;
  /** YYYY-MM-DD, or YYYY-MM when `period` is "month". */
  validFrom: string;
  reason: string;
  /** Only with `presentation`: what the bottle or box holds (R-05). */
  amount?: number;
  unit?: "ml" | "dosis";
}

/** Domain fields shown by another control of this form. */
const FIELD_ALIASES: Record<string, string> = { month: "validFrom", price: "value" };

interface PriceChangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  valueLabel: string;
  initialValue: number | null;
  today: string;
  /** "month" asks for a month instead of a date (CPI). */
  period?: "day" | "month";
  /** Asks for the presentation too (drug prices). */
  presentation?: { amount: number | null; unit: "ml" | "dosis" } | null;
  /** Rejects with the domain error; its `field` puts the message next to the control. */
  onSubmit: (input: PriceChangeInput) => Promise<unknown>;
}

function FieldError({ id, message }: { id: string; message: string | null }) {
  return message ? (
    <p id={id} role="alert" className="text-xs font-medium text-red-700">
      {message}
    </p>
  ) : null;
}

function Labeled({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Value, validity and mandatory reason of a price change (R-01, R-02, D-07). */
export default function PriceChangeDialog({
  open, onOpenChange, title, description, valueLabel, initialValue, today, onSubmit, period = "day", presentation = null,
}: PriceChangeDialogProps) {
  const id = useId();
  const [value, setValue] = useState("");
  const firstPeriod = period === "month" ? today.slice(0, 7) : today;
  const [validFrom, setValidFrom] = useState(firstPeriod);
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState<"ml" | "dosis">("ml");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field: string | null; message: string } | null>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!open) return;
    setValue(initialValue === null ? "" : String(initialValue).replace(".", ","));
    setValidFrom(firstPeriod);
    setAmount(presentation?.amount ? String(presentation.amount) : "");
    setUnit(presentation?.unit ?? "ml");
    setReason("");
    setError(null);
    // Reset only when the dialog opens: `presentation` is a new object on each render.
  }, [open]);

  useEffect(() => {
    if (!error) return;
    const control = error.field ? document.getElementById(`${id}-${error.field}`) : null;
    (control ?? summaryRef.current)?.focus();
  }, [error, id]);

  const errorFor = (field: string) => (error?.field === field ? error.message : null);
  const known = ["value", "validFrom", "reason", "amount", "unit"];

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const extra = presentation ? { amount: parseAmount(amount), unit } : {};
      await onSubmit({ value: parseAmount(value), validFrom, reason, ...extra });
      onOpenChange(false);
    } catch (e) {
      const raw = e instanceof Error && "field" in e && typeof e.field === "string" ? e.field : null;
      const field = raw ? (FIELD_ALIASES[raw] ?? raw) : null;
      setError({ field: field && known.includes(field) ? field : null, message: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const describedBy = (field: string) => (errorFor(field) ? `${id}-${field}-error` : undefined);

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md sm:max-w-md bg-card border-border rounded-2xl p-5 overscroll-contain">
        <form
          noValidate
          autoComplete="off"
          className="min-w-0 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-serif text-lg text-balance">{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          {presentation && (
            <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
              <Labeled id={`${id}-amount`} label="Contenido de la presentación">
                <input
                  id={`${id}-amount`}
                  name="amount"
                  inputMode="decimal"
                  placeholder="Ej.: 100…"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  aria-invalid={Boolean(errorFor("amount")) || undefined}
                  aria-describedby={describedBy("amount")}
                  className={`${inputClass} font-mono tabular-nums`}
                />
                <FieldError id={`${id}-amount-error`} message={errorFor("amount")} />
              </Labeled>
              <Labeled id={`${id}-unit`} label="Unidad">
                <select id={`${id}-unit`} name="unit" value={unit} onChange={(e) => setUnit(e.target.value as "ml" | "dosis")} className={inputClass}>
                  <option value="ml">ml</option>
                  <option value="dosis">dosis</option>
                </select>
              </Labeled>
            </div>
          )}

          <Labeled id={`${id}-value`} label={valueLabel}>
            <input
              id={`${id}-value`}
              name="value"
              inputMode="decimal"
              placeholder="Ej.: 1.234,56…"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-invalid={Boolean(errorFor("value")) || undefined}
              aria-describedby={describedBy("value")}
              className={`${inputClass} font-mono tabular-nums`}
            />
            <FieldError id={`${id}-value-error`} message={errorFor("value")} />
          </Labeled>

          <Labeled
            id={`${id}-validFrom`}
            label={period === "month" ? "Mes" : "Vigente desde"}
            hint={period === "month" ? "No se carga un mes futuro. Si el mes ya está, se corrige." : "No puede ser posterior a hoy. Para una fecha ya cargada, reemplaza el valor."}
          >
            <input
              id={`${id}-validFrom`}
              name="validFrom"
              type={period === "month" ? "month" : "date"}
              max={firstPeriod}
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
              aria-invalid={Boolean(errorFor("validFrom")) || undefined}
              aria-describedby={describedBy("validFrom")}
              className={inputClass}
            />
            <FieldError id={`${id}-validFrom-error`} message={errorFor("validFrom")} />
          </Labeled>

          <Labeled id={`${id}-reason`} label="Motivo del cambio" hint="Queda en el historial con tu usuario y la fecha.">
            <textarea
              id={`${id}-reason`}
              name="reason"
              rows={3}
              maxLength={500}
              placeholder="Ej.: precio de diciembre informado por el tambo…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={Boolean(errorFor("reason")) || undefined}
              aria-describedby={describedBy("reason")}
              className={inputClass}
            />
            <FieldError id={`${id}-reason-error`} message={errorFor("reason")} />
          </Labeled>

          {error && !error.field && (
            <p ref={summaryRef} tabIndex={-1} role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 outline-none">
              {error.message}
            </p>
          )}

          <DialogFooter className="gap-2">
            <button type="button" className={secondaryButtonClass} onClick={() => onOpenChange(false)} disabled={busy}>
              Cancelar
            </button>
            <button type="submit" className={primaryButtonClass} disabled={busy}>
              {busy ? "Guardando…" : "Guardar cambio"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
