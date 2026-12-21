import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { formatAnimalId } from "../../../utils/ids";
import { dailyGainLabel, daysInRecria, formatIsoDate, weightLabel } from "../domain/rules.ts";
import type { RecriaCalf } from "../domain/types.ts";
import { useWeighings } from "../hooks/useWeighings";
import WeighingForm from "./WeighingForm";
import WeighingHistory from "./WeighingHistory";

interface RecriaAnimalDetailProps {
  calf: RecriaCalf;
  performedBy: string;
  /** Refreshes the area list after a weighing so "último peso" and gain update. */
  onWeighed: (message: string) => void | Promise<void>;
  onBack: () => void;
  /** Vet-only actions (death, exit). */
  actions?: ReactNode;
}

/** Calf detail: summary, weighing form and weighing history. */
export default function RecriaAnimalDetail({
  calf,
  performedBy,
  onWeighed,
  onBack,
  actions,
}: RecriaAnimalDetailProps) {
  const { weighings, loading, error, reload } = useWeighings(calf.id);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const days = daysInRecria(calf.admittedAt, new Date());

  // Move focus to the heading when another calf opens (keyboard and screen reader users).
  useEffect(() => {
    headingRef.current?.focus();
  }, [calf.id]);

  async function handleSaved(message: string) {
    await Promise.all([reload(), onWeighed(message)]);
  }

  return (
    <section aria-labelledby="recria-detail-title" className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground lg:hidden touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Volver a la lista
      </button>

      <div>
        <h2
          id="recria-detail-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-xl text-foreground text-balance focus:outline-none"
        >
          {calf.caravana || formatAnimalId(calf.senasaId)}
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <Fact label="SENASA" value={formatAnimalId(calf.senasaId)} />
          <Fact label="Días en recría" value={days == null ? "—" : String(days)} />
          <Fact label="Último peso" value={weightLabel(calf.lastWeightKg)} />
          <Fact label="Ganancia diaria" value={dailyGainLabel(calf.dailyGainKg)} />
          {calf.lastWeighedOn ? <Fact label="Último pesaje" value={formatIsoDate(calf.lastWeighedOn)} /> : null}
        </dl>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-3 font-semibold text-foreground">Registrar pesaje</h3>
        <WeighingForm
          calfId={calf.id}
          performedBy={performedBy}
          lastWeighedOn={calf.lastWeighedOn}
          onSaved={handleSaved}
        />
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-foreground">Historial de pesajes</h3>
        <WeighingHistory weighings={weighings} loading={loading} error={error} />
      </div>

      {actions ? <div className="flex flex-wrap gap-2 border-t border-border pt-4">{actions}</div> : null}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="tabular-nums text-foreground">{value}</dd>
    </div>
  );
}
