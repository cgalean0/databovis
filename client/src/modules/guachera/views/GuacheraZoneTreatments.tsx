import { ArrowLeft } from "lucide-react";
import type { Ternero } from "../../../types";
import { TodayTreatmentsView } from "../../tratamientos";
import { calvesInZone, zoneById, type ZoneId } from "../domain/distribution";
import type { GuacheraPen } from "../domain/pens";

interface GuacheraZoneTreatmentsProps {
  zone: ZoneId;
  calves: readonly Ternero[];
  pens: readonly GuacheraPen[];
  performedBy: string;
  onBack: () => void;
}

/** Today's doses of one distribution zone, opened from its overview card (feature 026 S1). */
export default function GuacheraZoneTreatments({ zone, calves, pens, performedBy, onBack }: GuacheraZoneTreatmentsProps) {
  const info = zoneById(zone);
  const calfIds = calvesInZone(zone, calves, pens);
  const zonePens = "penKind" in info.source ? pens.filter((p) => p.kind === (info.source as { penKind: string }).penKind) : [];

  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-foreground touch-manipulation hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Volver a la vista general
      </button>
      <p className="mb-1 text-sm text-muted-foreground">
        {calfIds.length} animal{calfIds.length !== 1 ? "es" : ""} en {info.label.toLowerCase()}
        {zonePens.length > 0 ? ` · ${zonePens.map((p) => p.name).join(", ")}` : ""}
      </p>
      <TodayTreatmentsView
        area="GUACHERA"
        performedBy={performedBy}
        calfIds={calfIds}
        title={`Tratamientos de hoy · ${info.label}`}
      />
    </div>
  );
}
