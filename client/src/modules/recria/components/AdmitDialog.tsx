import { useId, useState } from "react";
import { formatAnimalId } from "../../../utils/ids";
import { admitToRecria, describeError } from "../adapters/recriaApi.ts";
import { validateAdmissionPen } from "../domain/pens.ts";
import type { Pen, ReadyCalf } from "../domain/types.ts";
import ConfirmDialog from "./ConfirmDialog";
import PenSelect from "./PenSelect";

interface AdmitDialogProps {
  calf: ReadyCalf;
  pens: Pen[];
  performedBy: string;
  onAdmitted: (calf: ReadyCalf) => void | Promise<void>;
  onCancel: () => void;
}

/** Confirmation to admit a calf from guachera into recría. */
export default function AdmitDialog({ calf, pens, performedBy, onAdmitted, onCancel }: AdmitDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [penId, setPenId] = useState("");
  const [penError, setPenError] = useState<string | undefined>();
  const penFieldId = useId();
  const name = calf.caravana || formatAnimalId(calf.senasaId);

  async function confirm() {
    const missing = validateAdmissionPen(penId);
    setPenError(missing ?? undefined);
    if (missing) {
      document.getElementById(penFieldId)?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await admitToRecria(calf.id, penId, performedBy);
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
    >
      <PenSelect
        id={penFieldId}
        label="Corral"
        pens={pens}
        value={penId}
        onChange={(v) => {
          setPenId(v);
          setPenError(undefined);
        }}
        error={penError}
      />
    </ConfirmDialog>
  );
}
