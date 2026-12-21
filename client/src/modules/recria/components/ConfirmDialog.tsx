import { useRef, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../app/components/ui/dialog";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  busyLabel: string;
  submitting: boolean;
  /** Server message (verbatim) when the last attempt failed. */
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  /** Extra fields (e.g. the exit destination) rendered above the actions. */
  children?: ReactNode;
}

/** Confirmation dialog: focus moves into it, Escape cancels, focus returns to the opener. */
export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  busyLabel,
  submitting,
  error,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const openerRef = useRef<HTMLElement | null>(null);
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !submitting) onCancel();
      }}
    >
      <DialogContent
        className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border-border bg-card p-5 sm:max-w-md"
        onOpenAutoFocus={() => {
          openerRef.current = document.activeElement as HTMLElement | null;
        }}
        onCloseAutoFocus={() => {
          const opener = openerRef.current;
          if (opener && opener !== document.body && opener.isConnected) opener.focus();
        }}
      >
        <DialogHeader className="gap-0 pr-10 text-left">
          <DialogTitle className="font-serif text-lg font-bold text-foreground text-balance">
            {title}
          </DialogTitle>
          <DialogDescription className="mt-1">{description}</DialogDescription>
        </DialogHeader>
        {children}
        {error ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="min-h-11 rounded-lg border border-border px-4 text-sm hover:bg-muted disabled:opacity-60 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {submitting ? busyLabel : confirmLabel}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
