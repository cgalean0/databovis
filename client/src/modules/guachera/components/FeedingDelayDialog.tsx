import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../../app/components/ui/dialog";
import { DELAY_OPTIONS } from "../domain/addEvents";

interface FeedingDelayDialogProps {
  open: boolean;
  /** Who gets the delay: "0011" or "Corral 3 (8 animales)". */
  target: string;
  /** Delay shown first; for a pen, the one most of its calves have. */
  initialWeeks: number;
  saving: boolean;
  error: string | null;
  /** Resolves true once saved; false keeps the dialog open with the error. */
  onSave: (weeks: number) => Promise<boolean>;
  onClose: () => void;
}

/** Feeding delay as an event of an animal or a pen (feature 026 S6, S10). */
export default function FeedingDelayDialog({
  open,
  target,
  initialWeeks,
  saving,
  error,
  onSave,
  onClose,
}: FeedingDelayDialogProps) {
  const [weeks, setWeeks] = useState(initialWeeks);
  useEffect(() => {
    if (open) setWeeks(initialWeeks);
  }, [open, initialWeeks]);

  return (
    <Dialog open={open} onOpenChange={(next) => (!next && !saving ? onClose() : undefined)}>
      <DialogContent aria-describedby={undefined} className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg">Atraso de alimentación · {target}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onSave(weeks)) onClose();
          }}
          className="space-y-4"
        >
          <fieldset>
            <legend className="mb-2 text-sm text-muted-foreground">
              Semanas que se corre su plan de leche.
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {DELAY_OPTIONS.map((option) => (
                <label
                  key={option.weeks}
                  className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-semibold touch-manipulation has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring ${
                    weeks === option.weeks
                      ? "border-[#1f5d42] bg-[#1f5d42] text-white"
                      : "border-border bg-card text-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    name="delay-weeks"
                    value={option.weeks}
                    checked={weeks === option.weeks}
                    onChange={() => setWeeks(option.weeks)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div role="status" aria-live="polite">
            {error ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-11 rounded-lg bg-[#1f5d42] px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
