import {
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../app/components/ui/dialog";
import { errorMessage } from "../hooks/PharmacyProvider";
import { ORDER_STATUS_LABELS, type Order, type OrderStatus } from "../domain/types";
import { formatDateTime } from "../utils/format";

export const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-red-400 disabled:opacity-60";

/** Same look as inputClass but sized to its content (filters in toolbars). */
export const compactInputClass = inputClass.replace("w-full ", "w-auto ");

/** Same look as inputClass without a width, for callers that set one (w-20, w-24…). */
export const sizedInputClass = inputClass.replace("w-full ", "");

export const primaryButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors";

export const secondaryButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50 transition-colors";

export const dangerButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 transition-colors";

// ------------------------------------------------------------ field errors

interface FieldErrorState {
  field: string | null;
  message: string | null;
}

/** Error of the enclosing FormDialog, so fields can render it inline. */
const FieldErrorContext = createContext<FieldErrorState>({ field: null, message: null });

/** Makes a form error available to Field / FieldErrorSlot outside FormDialog. */
export function FieldErrorProvider({ field, message, children }: FieldErrorState & { children: ReactNode }) {
  return <FieldErrorContext.Provider value={{ field, message }}>{children}</FieldErrorContext.Provider>;
}

/**
 * Renders the form error inline when it belongs to `name` and moves focus to
 * `focusId` (the control) or to the message itself.
 */
export function FieldErrorSlot({ name, focusId }: { name: string; focusId?: string }) {
  const { field, message } = useContext(FieldErrorContext);
  const ref = useRef<HTMLParagraphElement>(null);
  const active = Boolean(message) && field === name;

  useEffect(() => {
    if (!active) return;
    const control = focusId ? document.getElementById(focusId) : null;
    (control ?? ref.current)?.focus();
  }, [active, message, focusId]);

  return (
    <p
      ref={ref}
      tabIndex={-1}
      data-error-field={name}
      id={focusId ? `${focusId}-error` : undefined}
      role={active ? "alert" : undefined}
      className={active ? "text-xs font-medium text-red-700 outline-none" : "hidden"}
    >
      {active ? message : null}
    </p>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  /** Domain field name this control maps to, for inline errors. */
  name?: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, name, hint, children }: FieldProps) {
  const { field, message } = useContext(FieldErrorContext);
  const invalid = Boolean(name && message && field === name);
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        "aria-invalid": invalid || undefined,
        "aria-describedby": invalid ? `${htmlFor}-error` : undefined,
      })
    : children;

  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-foreground">
        {label}
      </label>
      {control}
      {name && <FieldErrorSlot name={name} focusId={htmlFor} />}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative flex-1 min-w-[12rem]">
      <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        name="search"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder.replace(/…$/, "")}
        className={`${inputClass} pl-9`}
      />
    </div>
  );
}

/** Mutually exclusive view switch (buttons with aria-pressed, not an ARIA tab widget). */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  stretch,
}: {
  label: string;
  value: T;
  options: { id: T; label: string; count?: number }[];
  onChange: (id: T) => void;
  stretch?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-1 rounded-xl bg-muted p-1 ${stretch ? "" : "sm:inline-flex"}`}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={`tap-target rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${stretch ? "flex-1 sm:flex-none" : ""} ${
            value === option.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {option.label}
          {option.count !== undefined && <span className="ml-1.5 font-mono text-xs opacity-70">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  PENDIENTE: "bg-amber-100 text-amber-800",
  EN_PREPARACION: "bg-sky-100 text-sky-800",
  LISTO_PARA_RETIRAR: "bg-emerald-100 text-emerald-800",
  RETIRADO: "bg-muted text-muted-foreground",
  CANCELADO: "bg-muted text-muted-foreground line-through",
  RECHAZADO: "bg-red-100 text-red-800",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${STATUS_STYLES[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

/** Tracks a pending async submit and its user-facing error (with the field it belongs to, if any). */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setErrorState] = useState<FieldErrorState>({ field: null, message: null });
  const setError = (message: string | null, field: string | null = null) => setErrorState({ message, field });
  async function submit<T>(action: () => Promise<T>): Promise<T | undefined> {
    setBusy(true);
    setError(null);
    try {
      return await action();
    } catch (e) {
      const field = e instanceof Error && "field" in e && typeof e.field === "string" ? e.field : null;
      setError(errorMessage(e), field);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error: error.message, errorField: error.field, setError, submit };
}

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  error: string | null;
  /** Domain field of the error; shown inline next to that field when the form has it. */
  errorField?: string | null;
  busy: boolean;
  submitLabel: string;
  onSubmit: () => void;
  wide?: boolean;
  children: ReactNode;
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  error,
  errorField = null,
  busy,
  submitLabel,
  onSubmit,
  wide,
  children,
}: FormDialogProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [inline, setInline] = useState(false);

  // Show the error next to its field when one claims it; otherwise as a summary that takes focus.
  useLayoutEffect(() => {
    const claimed = Boolean(
      error && errorField && formRef.current?.querySelector(`[data-error-field="${CSS.escape(errorField)}"]`),
    );
    setInline(claimed);
    if (error && !claimed) summaryRef.current?.focus();
  }, [error, errorField]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[90vh] overflow-y-auto overflow-x-hidden overscroll-contain grid-cols-[minmax(0,1fr)] w-[calc(100%-2rem)] bg-card border-border rounded-2xl p-5 ${
          wide ? "max-w-2xl sm:max-w-2xl" : "max-w-md sm:max-w-md"
        }`}
      >
        <FieldErrorContext.Provider value={{ field: errorField, message: error }}>
          <form
            ref={formRef}
            autoComplete="off"
            noValidate
            className="min-w-0 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <DialogHeader>
              <DialogTitle className="font-serif text-lg text-balance">{title}</DialogTitle>
              {description ? <DialogDescription>{description}</DialogDescription> : null}
            </DialogHeader>
            {children}
            <div ref={summaryRef} tabIndex={-1} className="outline-none empty:hidden">
              {!inline && <ErrorText message={error} />}
            </div>
            <DialogFooter className="gap-2">
              <button type="button" className={secondaryButtonClass} onClick={() => onOpenChange(false)} disabled={busy}>
                Cancelar
              </button>
              <button type="submit" className={primaryButtonClass} disabled={busy}>
                {busy ? "Guardando…" : submitLabel}
              </button>
            </DialogFooter>
          </form>
        </FieldErrorContext.Provider>
      </DialogContent>
    </Dialog>
  );
}

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Confirmation step for actions that cannot be undone. */
export function ConfirmDialog({ title, description, confirmLabel, tone = "primary", busy, error, onConfirm, onClose }: ConfirmDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-sm sm:max-w-sm bg-card border-border rounded-2xl p-5 overscroll-contain">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg text-balance">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <ErrorText message={error ?? null} />
        <DialogFooter className="gap-2">
          <button type="button" className={secondaryButtonClass} onClick={onClose} disabled={busy}>
            Volver
          </button>
          <button type="button" className={tone === "danger" ? dangerButtonClass : primaryButtonClass} onClick={onConfirm} disabled={busy}>
            {busy ? "Procesando…" : confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Parses an integer form value; returns NaN for empty or non-integer input so domain rules reject it. */
export function parseIntInput(value: string): number {
  return /^\s*-?\d+\s*$/.test(value) ? Number(value) : Number.NaN;
}

export function OrderTimeline({ order }: { order: Order }) {
  return (
    <ol className="space-y-1.5 border-l-2 border-border pl-3">
      {order.events.map((event) => (
        <li key={event.id} className="text-xs">
          <span className="font-semibold text-foreground">{ORDER_STATUS_LABELS[event.to]}</span>
          <span className="text-muted-foreground">
            {" "}
            · {event.actor.name} · {formatDateTime(event.at)}
          </span>
          {event.note && <p className="text-muted-foreground">{event.note}</p>}
        </li>
      ))}
    </ol>
  );
}
