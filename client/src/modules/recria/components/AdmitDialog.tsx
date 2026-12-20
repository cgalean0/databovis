import { useState } from "react";
import { formatAnimalId } from "../../../utils/ids";
import { admitToRecria, describeError } from "../adapters/recriaApi.ts";
import type { ReadyCalf } from "../domain/types.ts";
import ConfirmDialog from "./ConfirmDialog";

interface AdmitDialogProps {
  calf: ReadyCalf;
  performedBy: string;
  onAdmitted: (calf: ReadyCalf) => void | Promise<void>;
  onCancel: () => void;
}

/** Confirmation to admit a calf from guachera into recría. */
export default function AdmitDialog({ calf, performedBy, onAdmitted, onCancel }: AdmitDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = calf.caravana || formatAnimalId(calf.senasaId);

  async function confirm() {
    setSubmitting(true);
    setError(null);
    try {
      await admitToRecria(calf.id, performedBy);
      await onAdmitted(calf);
    } catch (e) {
      setError(describeError(e));
      setSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      title="Ingresar a Recría"
      description={`¿Ingresar a ${name} (SENASA ${formatAnimalId(calf.senasaId)}) a Recría? Deja de figurar en Guachera.`}
      confirmLabel="Confirmar ingreso"
      busyLabel="Ingresando…"
      submitting={submitting}
      error={error}
      onConfirm={confirm}
      onCancel={onCancel}
    />
  );
}
