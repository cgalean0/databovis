import type { CalfResponse } from "../../../api/calves";
import type { Ternero } from "../../../types";
import type { FormValues } from "../domain/calfForm.ts";
import PrePartoFormComponent from "../components/PrePartoForm";
import type { PrePartoFormData } from "../components/PrePartoForm";

interface ParteroFormProps {
  editingTernero: Ternero | null;
  offline: boolean;
  submitting?: boolean;
  submitError?: string | null;
  onSave: (data: PrePartoFormData) => void | Promise<void>;
  onCancel: () => void;
  /** Feature 025: the recorded calf to edit, and the save of that edit. */
  initial?: CalfResponse | null;
  onUpdate?: (values: FormValues) => void | Promise<void>;
}

export default function ParteroForm({
  editingTernero,
  offline,
  submitting,
  submitError,
  onSave,
  onCancel,
  initial,
  onUpdate,
}: ParteroFormProps) {
  return (
    <PrePartoFormComponent
      offline={offline}
      submitting={submitting}
      submitError={submitError}
      onSave={onSave}
      onCancel={onCancel}
      initial={initial}
      onUpdate={onUpdate}
    />
  );
}
