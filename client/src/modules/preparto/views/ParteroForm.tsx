import type { Ternero } from "../../../types";
import PrePartoFormComponent from "../components/PrePartoForm";
import type { PrePartoFormData } from "../components/PrePartoForm";

interface ParteroFormProps {
  editingTernero: Ternero | null;
  offline: boolean;
  submitting?: boolean;
  submitError?: string | null;
  onSave: (data: PrePartoFormData) => void | Promise<void>;
  onCancel: () => void;
}

export default function ParteroForm({
  editingTernero,
  offline,
  submitting,
  submitError,
  onSave,
  onCancel,
}: ParteroFormProps) {
  return (
    <PrePartoFormComponent
      offline={offline}
      submitting={submitting}
      submitError={submitError}
      onSave={onSave}
      onCancel={onCancel}
    />
  );
}
