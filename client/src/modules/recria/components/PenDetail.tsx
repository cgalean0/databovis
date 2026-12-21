import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { animalNumber } from "../../../utils/ids";
import { formatDateTime, kgLabel, readingLabel } from "../domain/pens.ts";
import type { Diet, Pen, RecriaCalf } from "../domain/types.ts";
import { useDietChanges, useReadings } from "../hooks/useHistory";
import DietChangeForm from "./DietChangeForm";
import DietChangeHistory from "./DietChangeHistory";
import ReadingForm from "./ReadingForm";
import ReadingHistory from "./ReadingHistory";

interface PenDetailProps {
  pen: Pen;
  diets: Diet[];
  animals: RecriaCalf[];
  performedBy: string;
  onBack: () => void;
  /** Refreshes the pens after a change; the message is announced. */
  onChanged: (message: string) => void | Promise<void>;
}

/** Vet view of one pen: animals, diet assignment, reading form and both histories. */
export default function PenDetail({ pen, diets, animals, performedBy, onBack, onChanged }: PenDetailProps) {
  const readings = useReadings(pen.id);
  const changes = useDietChanges(pen.id);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inPen = animals.filter((c) => c.penId === pen.id);
  const pg = usePagination(inPen);

  useEffect(() => {
    headingRef.current?.focus();
  }, [pen.id]);

  return (
    <section aria-labelledby="pen-detail-title" className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground lg:hidden touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Volver a los corrales
      </button>

      <div>
        <h2
          id="pen-detail-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-xl text-foreground text-balance focus:outline-none"
        >
          {pen.name}
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <Fact label="Dieta" value={pen.diet?.name ?? "Sin dieta"} />
          <Fact label="Por animal" value={pen.diet ? `${kgLabel(pen.kgPerAnimalPerDay)}/día` : "—"} />
          <Fact label="Animales" value={String(pen.animals)} />
          <Fact label="Ración del día" value={`${kgLabel(pen.dailyRationKg)}/día`} />
        </dl>
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-foreground">Animales del corral</h3>
        {inPen.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay animales en este corral.</p>
        ) : (
          <ul aria-label={`Animales de ${pen.name}`} className="flex flex-wrap gap-2">
            {pg.items.map((c) => (
              <li key={c.id} className="rounded-lg border border-border bg-card px-3 py-2 font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">
                {animalNumber(c)}
              </li>
            ))}
          </ul>
        )}
        <Pagination page={pg} onPageChange={pg.setPage} label="animales del corral" />
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-3 font-semibold text-foreground">{pen.diet ? "Cambiar la ración" : "Asignar dieta"}</h3>
        {diets.length === 0 ? (
          <p className="text-sm text-muted-foreground">Primero creá una dieta en “Dietas”.</p>
        ) : (
          <DietChangeForm
            key={`${pen.id}-${pen.diet?.id ?? "none"}-${pen.kgPerAnimalPerDay ?? "none"}`}
            pen={pen}
            diets={diets}
            performedBy={performedBy}
            onSaved={async (message) => {
              await Promise.all([changes.reload(), onChanged(message)]);
            }}
          />
        )}
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-foreground">Historial de dieta</h3>
        <DietChangeHistory changes={changes.rows} loading={changes.loading} error={changes.error} />
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-3 font-semibold text-foreground">Registrar lectura de comedero</h3>
        <ReadingForm
          penId={pen.id}
          penName={pen.name}
          performedBy={performedBy}
          onSaved={async (message) => {
            await Promise.all([readings.reload(), onChanged(message)]);
          }}
        />
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-foreground">Historial de lecturas</h3>
        <ReadingHistory readings={readings.rows} loading={readings.loading} error={readings.error} />
      </div>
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

/** One-line summary of the last reading, used by the pen cards. */
export function lastReadingLabel(pen: Pen, nameOf: (email: string) => string = (e) => e): string {
  const r = pen.lastReading;
  return r ? `${r.score} · ${readingLabel(r.score)} · ${formatDateTime(r.recordedAt)} · ${nameOf(r.recordedBy)}` : "Sin lecturas";
}
