import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../../app/components/ui/dialog";
import { localDateTimeOf } from "../../../api/treatments";
import type { ImmunityRecord } from "../adapters/immunityApi";
import {
  IMMUNITY_LABEL,
  WINDOW_LABEL,
  classifySerumBrix,
  colostrumQuality,
  hoursOfLife,
  measurementWindow,
} from "../domain/immunity";
import { LEVEL_CLS } from "./ImmunityCard";

interface ImmunityDialogProps {
  open: boolean;
  /** "0011": the calf's number. */
  target: string;
  birthDateTime: string;
  colostrumBrix?: number | null;
  current?: ImmunityRecord;
  saving: boolean;
  error: string | null;
  /** Resolves true once saved; false keeps the dialog open with the error. */
  onSave: (serumBrix: number, measuredAt: string) => Promise<boolean>;
  onClose: () => void;
}

/** Serum Brix by refractometry, between 24 and 48 h of life (feature 027 S1). */
export default function ImmunityDialog({
  open,
  target,
  birthDateTime,
  colostrumBrix,
  current,
  saving,
  error,
  onSave,
  onClose,
}: ImmunityDialogProps) {
  const [brix, setBrix] = useState("");
  const [measuredAt, setMeasuredAt] = useState("");
  useEffect(() => {
    if (!open) return;
    setBrix(current ? String(current.serumBrix) : "");
    setMeasuredAt((current?.measuredAt ?? localDateTimeOf(new Date())).slice(0, 16));
  }, [open, current]);

  const value = brix.trim() === "" ? null : Number(brix);
  const valid = value != null && Number.isFinite(value) && value >= 0 && value <= 20 && measuredAt !== "";
  const hours = measuredAt ? hoursOfLife(birthDateTime, `${measuredAt}:00`) : null;
  const window = hours == null ? null : measurementWindow(hours);
  const quality = colostrumQuality(colostrumBrix);
  const level = value != null && valid ? classifySerumBrix(value) : null;

  return (
    <Dialog open={open} onOpenChange={(next) => (!next && !saving ? onClose() : undefined)}>
      <DialogContent aria-describedby={undefined} className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg">Inmunidad · {target}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (value != null && valid && (await onSave(value, `${measuredAt}:00`))) onClose();
          }}
          className="space-y-4"
        >
          <p className="rounded-lg bg-muted px-3 py-2 text-sm">
            Calostro (preparto):{" "}
            <span className="font-mono font-semibold">
              {quality == null ? "sin dato" : `${colostrumBrix} % Brix · ${quality === "BUENO" ? "bueno" : "bajo"}`}
            </span>
          </p>
          <div>
            <label htmlFor="immunity-brix" className="mb-1.5 block text-sm font-medium">
              Brix sérico (%) *
            </label>
            <input
              id="immunity-brix"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              max="20"
              required
              value={brix}
              onChange={(e) => setBrix(e.target.value)}
              placeholder="ej. 9.2"
              className="w-full rounded-lg border border-border bg-input-background px-3 py-2.5 font-mono"
            />
            {level ? (
              <p className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${LEVEL_CLS[level]}`}>
                Inmunidad {IMMUNITY_LABEL[level].toLowerCase()}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="immunity-at" className="mb-1.5 block text-sm font-medium">
              Fecha y hora de la medición *
            </label>
            <input
              id="immunity-at"
              type="datetime-local"
              required
              value={measuredAt}
              onChange={(e) => setMeasuredAt(e.target.value)}
              className="w-full rounded-lg border border-border bg-input-background px-3 py-2.5 font-mono"
            />
            {hours != null && window ? (
              <p className={`mt-1 text-xs ${window === "EN_VENTANA" ? "text-muted-foreground" : "text-amber-700"}`}>
                {hours} h de vida · {WINDOW_LABEL[window]}
                {window !== "EN_VENTANA" ? " (se recomienda medir entre las 24 y 48 h)" : ""}
              </p>
            ) : null}
          </div>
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
              disabled={saving || !valid}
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
