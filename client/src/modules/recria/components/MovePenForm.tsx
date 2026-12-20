import { useId, useState, type FormEvent } from "react";
import { MoveRight } from "lucide-react";
import { describeError, moveCalfToPen } from "../adapters/recriaApi.ts";
import type { Pen, RecriaCalf } from "../domain/types.ts";
import { ALERT, PRIMARY } from "./formStyles";
import PenSelect from "./PenSelect";

interface MovePenFormProps {
  calf: RecriaCalf;
  pens: Pen[];
  performedBy: string;
  onMoved: (message: string) => void | Promise<void>;
}

/** Vet-only: move the animal to another pen (R-03). */
export default function MovePenForm({ calf, pens, performedBy, onMoved }: MovePenFormProps) {
  const uid = useId();
  const [penId, setPenId] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setServerError(null);
    if (!penId) {
      setError("Elegí el corral de destino.");
      document.getElementById(uid)?.focus();
      return;
    }
    setError(undefined);
    setSaving(true);
    try {
      await moveCalfToPen(calf.id, penId, performedBy);
      const target = pens.find((p) => p.id === penId);
      setPenId("");
      await onMoved(`Animal movido a ${target?.name ?? "otro corral"}.`);
    } catch (e) {
      setServerError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <PenSelect
        id={uid}
        label="Mover a"
        pens={pens}
        value={penId}
        onChange={setPenId}
        excludeId={calf.penId}
        error={error}
      />
      {serverError ? <p role="alert" className={ALERT}>{serverError}</p> : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <MoveRight size={15} aria-hidden="true" />
        {saving ? "Moviendo…" : "Mover animal"}
      </button>
    </form>
  );
}
