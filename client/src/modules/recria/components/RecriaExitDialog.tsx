import { useId, useState } from "react";
import { formatAnimalId } from "../../../utils/ids";
import { describeError, exitRecria } from "../adapters/recriaApi.ts";
import { EXIT_DESTINATIONS } from "../domain/rules.ts";
import type { ExitDestinationCode, RecriaCalf } from "../domain/types.ts";
import ConfirmDialog from "./ConfirmDialog";

interface RecriaExitDialogProps {
  calf: RecriaCalf;
  performedBy: string;
  onExited: (calf: RecriaCalf, destinationLabel: string) => void | Promise<void>;
  onCancel: () => void;
}

/** Exit from recría to Servicio / vaquillona or Feedlot, with confirmation. */
export default function RecriaExitDialog({ calf, performedBy, onExited, onCancel }: RecriaExitDialogProps) {
  const selectId = useId();
  const [destination, setDestination] = useState<ExitDestinationCode | "">("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const name = calf.caravana || formatAnimalId(calf.senasaId);

  async function confirm() {
    if (!destination) {
      setMissing(true);
      document.getElementById(selectId)?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await exitRecria(calf.id, destination, performedBy);
      const label = EXIT_DESTINATIONS.find((d) => d.value === destination)?.label ?? destination;
      await onExited(calf, label);
    } catch (e) {
      setError(describeError(e));
      setSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      title="Egresar de Recría"
      description={`${name} (SENASA ${formatAnimalId(calf.senasaId)}) sale de Recría y no admite más movimientos.`}
      confirmLabel="Confirmar egreso"
      busyLabel="Egresando…"
      submitting={submitting}
      error={error}
      onConfirm={confirm}
      onCancel={onCancel}
    >
      <div>
        <label htmlFor={selectId} className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Destino
        </label>
        <select
          id={selectId}
          value={destination}
          onChange={(e) => {
            setDestination(e.target.value as ExitDestinationCode | "");
            setMissing(false);
          }}
          aria-invalid={missing ? true : undefined}
          aria-describedby={missing ? `${selectId}-error` : undefined}
          className="mt-1 min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
        >
          <option value="">Seleccioná un destino…</option>
          {EXIT_DESTINATIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        {missing ? (
          <p id={`${selectId}-error`} className="mt-1 text-sm text-red-700">
            El destino de egreso es obligatorio.
          </p>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}
