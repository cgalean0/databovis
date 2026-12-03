import type { Ternero } from "../../../types";
import PrePartoFormComponent from "../components/PrePartoForm";
import type { PrePartoFormData } from "../components/PrePartoForm";

interface ParteroFormProps {
  editingTernero: Ternero | null;
  offline: boolean;
  onSave: (data: PrePartoFormData) => void;
  onCancel: () => void;
}

export default function ParteroForm({
  editingTernero,
  offline,
  onSave,
  onCancel,
}: ParteroFormProps) {
  return (
    <PrePartoFormComponent
      editingTernero={editingTernero ?? undefined}
      offline={offline}
      onSave={onSave}
      onCancel={onCancel}
    />
  );
}
