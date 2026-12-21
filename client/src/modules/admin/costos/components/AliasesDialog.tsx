import { useEffect, useId, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../app/components/ui/dialog";
import { errorMessage } from "../hooks/useCostSettings";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "./PriceChangeDialog";

interface AliasesDialogProps {
  drug: { name: string; aliases: string[] } | null;
  onClose: () => void;
  onSubmit: (input: { aliases: string[]; reason: string }) => Promise<unknown>;
}

/** R-06: other ways a drug is written in the treatments, one per line. */
export default function AliasesDialog({ drug, onClose, onSubmit }: AliasesDialogProps) {
  const id = useId();
  const [aliases, setAliases] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field: string | null; message: string } | null>(null);

  useEffect(() => {
    if (!drug) return;
    setAliases(drug.aliases.join("\n"));
    setReason("");
    setError(null);
  }, [drug]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ aliases: aliases.split("\n"), reason });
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
    <Dialog open={drug !== null} onOpenChange={(open) => !open && !busy && onClose()}>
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
            <DialogTitle className="font-serif text-lg text-balance">Alias de {drug?.name}</DialogTitle>
            <DialogDescription>
              Cómo aparece escrito en los tratamientos (marca, abreviatura). Un alias no puede pertenecer a otro medicamento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1">
            <label htmlFor={`${id}-aliases`} className="block text-xs font-semibold text-foreground">Alias, uno por línea</label>
            <textarea
              id={`${id}-aliases`}
              name="aliases"
              rows={4}
              spellCheck={false}
              placeholder={"Ej.: Nuflor…"}
              value={aliases}
              onChange={(e) => setAliases(e.target.value)}
              aria-invalid={error?.field === "aliases" || undefined}
              aria-describedby={error?.field === "aliases" ? `${id}-aliases-error` : undefined}
              className={inputClass}
            />
            {fieldError("aliases")}
          </div>
          <div className="space-y-1">
            <label htmlFor={`${id}-reason`} className="block text-xs font-semibold text-foreground">Motivo del cambio</label>
            <textarea
              id={`${id}-reason`}
              name="reason"
              rows={2}
              maxLength={500}
              placeholder="Ej.: en Preparto lo cargan por la marca…"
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
            <button type="submit" className={primaryButtonClass} disabled={busy}>{busy ? "Guardando…" : "Guardar alias"}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
