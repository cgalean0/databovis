import { useId, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../app/components/ui/dialog";
import { formatAnimalId } from "../../../utils/ids";
import { closeAlert, describeError } from "../adapters/alertsApi.ts";
import { validateClosingNote } from "../domain/rules.ts";
import type { Alert } from "../domain/types.ts";
import { ALERT_BOX, FIELD, LABEL, PRIMARY, SECONDARY } from "./formStyles.ts";

interface CloseAlertDialogProps {
  alert: Alert;
  performedBy: string;
  onClosed: (alert: Alert) => void | Promise<void>;
  onCancel: () => void;
}

/** Closing an alert needs a note (R-05). Focus moves in, Escape cancels, focus returns to the opener. */
export default function CloseAlertDialog({ alert, performedBy, onClosed, onCancel }: CloseAlertDialogProps) {
  const noteId = useId();
  const openerRef = useRef<HTMLElement | null>(null);
  const [note, setNote] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const name = alert.caravana || formatAnimalId(alert.senasaId);

  async function handleConfirm() {
    if (submitting) return;
    const problem = validateClosingNote(note);
    setFieldError(problem);
    setServerError(null);
    if (problem) {
      document.getElementById(noteId)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await onClosed(await closeAlert(alert.id, note.trim(), performedBy));
    } catch (e) {
      setServerError(describeError(e));
      setSubmitting(false);
    }
  }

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
            Cerrar alerta de {name}
          </DialogTitle>
          <DialogDescription className="mt-1">
            Contá cómo se resolvió, por ejemplo “tratado con Florfenicol” o “falsa alarma”.
          </DialogDescription>
        </DialogHeader>
        <div>
          <label htmlFor={noteId} className={LABEL}>
            Nota de cierre
          </label>
          <textarea
            id={noteId}
            name="closingNote"
            rows={3}
            autoComplete="off"
            placeholder="Ej.: tratado con Florfenicol…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? `${noteId}-error` : undefined}
            className={`${FIELD} ${fieldError ? "border-red-400" : "border-border"}`}
          />
          {fieldError ? (
            <p id={`${noteId}-error`} className="mt-1 text-sm text-red-700">
              {fieldError}
            </p>
          ) : null}
        </div>
        {serverError ? (
          <p role="alert" className={ALERT_BOX}>
            {serverError}
          </p>
        ) : null}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" onClick={onCancel} disabled={submitting} className={SECONDARY}>
            Cancelar
          </button>
          <button type="button" onClick={handleConfirm} disabled={submitting} className={PRIMARY}>
            {submitting ? "Cerrando…" : "Cerrar alerta"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
