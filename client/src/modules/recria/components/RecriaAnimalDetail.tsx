import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { animalNumber, formatAnimalId } from "../../../utils/ids";
import { penLabel } from "../domain/pens.ts";
import { dailyGainLabel, daysInRecria, formatIsoDate, weightLabel } from "../domain/rules.ts";
import type { Pen, RecriaCalf } from "../domain/types.ts";
import { usePenMoves } from "../hooks/useHistory";
import { useWeighings } from "../hooks/useWeighings";
import MovePenForm from "./MovePenForm";
import PenMoveHistory from "./PenMoveHistory";
import WeighingForm from "./WeighingForm";
import WeighingHistory from "./WeighingHistory";

interface RecriaAnimalDetailProps {
  calf: RecriaCalf;
  performedBy: string;
  /** Refreshes the area list after a weighing so "último peso" and gain update. */
  onWeighed: (message: string) => void | Promise<void>;
  onBack: () => void;
  /** Vet-only: pens to move the animal to; without them there is no move form. */
  pens?: Pen[];
  /** Refreshes the area after a pen move. */
  onMoved?: (message: string) => void | Promise<void>;
  /** Vet-only actions (death, exit). */
  actions?: ReactNode;
  /** Extra block after the weighing form (the peón's alert to the vet). */
  children?: ReactNode;
  /** The detail is its own screen (peón): the back button shows on every size. */
  standalone?: boolean;
  /** Label of the back button. */
  backLabel?: string;
}

/** Calf detail: summary, weighing form and weighing history. */
export default function RecriaAnimalDetail({
  calf,
  performedBy,
  onWeighed,
  onBack,
  pens,
  onMoved,
  actions,
  children,
  standalone = false,
  backLabel = "Volver a la lista",
}: RecriaAnimalDetailProps) {
  const { weighings, loading, error, reload } = useWeighings(calf.id);
  const moves = usePenMoves(calf.id);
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
        className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground touch-manipulation ${standalone ? "" : "lg:hidden"} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
      >
        <ArrowLeft size={15} aria-hidden="true" />
        {backLabel}
      </button>

      <div>
        <h2
          id="recria-detail-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground focus:outline-none"
        >
          {animalNumber(calf)}
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <Fact label="Botón" value={formatAnimalId(calf.senasaId)} />
          <Fact label="Corral" value={penLabel(calf.penNumber)} />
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

      {children}

      <div>
        <h3 className="mb-2 font-semibold text-foreground">Historial de pesajes</h3>
        <WeighingHistory weighings={weighings} loading={loading} error={error} />
      </div>

      {pens && onMoved ? (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 font-semibold text-foreground">Mover de corral</h3>
          <MovePenForm
            key={calf.penId ?? "none"}
            calf={calf}
            pens={pens}
            performedBy={performedBy}
            onMoved={async (message) => {
              await Promise.all([moves.reload(), onMoved(message)]);
            }}
          />
        </div>
      ) : null}

      <div>
        <h3 className="mb-2 font-semibold text-foreground">Historial de corrales</h3>
        <PenMoveHistory moves={moves.rows} loading={moves.loading} error={moves.error} />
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
