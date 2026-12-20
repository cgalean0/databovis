import { useState, type ReactNode } from "react";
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
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60";

/** Same look as inputClass but sized to its content (filters in toolbars). */
export const compactInputClass = inputClass.replace("w-full ", "w-auto ");

export const primaryButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors";

export const secondaryButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50 transition-colors";

export const dangerButtonClass =
  "tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 transition-colors";

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-foreground">
        {label}
      </label>
      {children}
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
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${inputClass} pl-9`}
      />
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

/** Tracks a pending async submit and its user-facing error. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit<T>(action: () => Promise<T>): Promise<T | undefined> {
    setBusy(true);
    setError(null);
    try {
      return await action();
    } catch (e) {
      setError(errorMessage(e));
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, submit };
}

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  error: string | null;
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
  busy,
  submitLabel,
  onSubmit,
  wide,
  children,
}: FormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[90vh] overflow-y-auto overflow-x-hidden grid-cols-[minmax(0,1fr)] w-[calc(100%-2rem)] bg-card border-border rounded-2xl p-5 ${
          wide ? "max-w-2xl sm:max-w-2xl" : "max-w-md sm:max-w-md"
        }`}
      >
        <form
          className="min-w-0 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-serif text-lg">{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          {children}
          <ErrorText message={error} />
          <DialogFooter className="gap-2">
            <button type="button" className={secondaryButtonClass} onClick={() => onOpenChange(false)} disabled={busy}>
              Cancelar
            </button>
            <button type="submit" className={primaryButtonClass} disabled={busy}>
              {busy ? "Guardando…" : submitLabel}
            </button>
          </DialogFooter>
        </form>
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
