import { useEffect, useId, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../app/components/ui/dialog";
import type { DietBasis } from "../domain/types";
import { errorMessage } from "../hooks/useCostSettings";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "./PriceChangeDialog";

interface DietBasisDialogProps {
  /** The basis in force, or null when the dialog is closed. */
  current: DietBasis | null;
  onClose: () => void;
  onSubmit: (input: { basis: DietBasis; reason: string }) => Promise<unknown>;
}

const OPTIONS: { basis: DietBasis; label: string; hint: string }[] = [
  { basis: "TAL_CUAL", label: "Tal cual", hint: "Los kg que se cargan en el mixer y llegan al comedero, con su humedad. Es lo habitual." },
  { basis: "MS", label: "Materia seca", hint: "Los kg sin agua, como formula la ración el nutricionista." },
];

/** D-13: how the kg of the recría diets are loaded. Changing it needs a reason and goes to the history. */
export default function DietBasisDialog({ current, onClose, onSubmit }: DietBasisDialogProps) {
  const id = useId();
  const [basis, setBasis] = useState<DietBasis>("TAL_CUAL");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field: string | null; message: string } | null>(null);

  useEffect(() => {
    if (!current) return;
    // Preselect the other basis: opening the dialog means wanting to change it.
    setBasis(current === "MS" ? "TAL_CUAL" : "MS");
    setReason("");
    setError(null);
  }, [current]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ basis, reason });
      onClose();
    } catch (e) {
      const field = e instanceof Error && "field" in e && typeof e.field === "string" ? e.field : null;
      setError({ field, message: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (field: string) =>
    error?.field === field ? (
      <p id={`${id}-${field}-error`} role="alert" className="text-xs font-medium text-red-700">{error.message}</p>
    ) : null;

  return (
    <Dialog open={current !== null} onOpenChange={(open) => !open && !busy && onClose()}>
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
            <DialogTitle className="font-serif text-lg text-balance">Base de los kg de las dietas</DialogTitle>
            <DialogDescription>
              Cómo están cargados los kg por animal y día de las dietas de Recría. Las dietas sin precio propio usan el precio genérico de esta base.
            </DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-2" aria-describedby={error?.field === "basis" ? `${id}-basis-error` : undefined}>
            <legend className="text-xs font-semibold text-foreground">Los kg están en</legend>
            {OPTIONS.map((option) => (
              <label
                key={option.basis}
                className={`flex cursor-pointer gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                  basis === option.basis ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                }`}
              >
                <input
                  type="radio"
                  name="basis"
                  value={option.basis}
                  checked={basis === option.basis}
                  onChange={() => setBasis(option.basis)}
                  className="mt-0.5 accent-primary"
                />
                <span>
                  <span className="block font-semibold text-foreground">
                    {option.label}
                    {option.basis === current && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(la actual)</span>}
                  </span>
                  <span className="block text-xs text-muted-foreground text-pretty">{option.hint}</span>
                </span>
              </label>
            ))}
            {fieldError("basis")}
          </fieldset>
          <div className="space-y-1">
            <label htmlFor={`${id}-reason`} className="block text-xs font-semibold text-foreground">Motivo del cambio</label>
            <textarea
              id={`${id}-reason`}
              name="reason"
              rows={2}
              maxLength={500}
              placeholder="Ej.: el vet de Recría confirmó que carga kg de materia seca…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={error?.field === "reason" || undefined}
              aria-describedby={error?.field === "reason" ? `${id}-reason-error` : undefined}
              className={inputClass}
            />
            {fieldError("reason")}
          </div>
          {error && !error.field && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>
          )}
          <DialogFooter className="gap-2">
            <button type="button" className={secondaryButtonClass} onClick={onClose} disabled={busy}>Cancelar</button>
            <button type="submit" className={primaryButtonClass} disabled={busy}>{busy ? "Guardando…" : "Guardar base"}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
