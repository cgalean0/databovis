import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useClinicalLocalStore } from "../../../hooks/useClinicalLocalStore";
import { useStaff } from "../../usuarios";
import { animalNumber } from "../../../utils/ids";
import type { RecriaCalf } from "../domain/types.ts";
import RecriaAnimalList from "./RecriaAnimalList";
import TreatmentForm from "./TreatmentForm";
import TreatmentHistory from "./TreatmentHistory";
import { clinicalHistory } from "../domain/health.ts";

interface SanidadSectionProps {
  animals: RecriaCalf[];
  loading: boolean;
  error: string | null;
  responsable: string;
  onMessage: (message: string) => void;
}

/** Vet "Sanidad": treatments and protocols for Recría animals, recorded with area RECRIA. */
export default function SanidadSection({ animals, loading, error, responsable, onMessage }: SanidadSectionProps) {
  const actingEmail = useStaff().current.email;
  const store = useClinicalLocalStore(actingEmail);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const selected = animals.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    if (selectedId) headingRef.current?.focus();
  }, [selectedId]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className={selected ? "hidden lg:block" : undefined}>
        <h2 className="mb-3 font-serif text-xl text-foreground">Sanidad</h2>
        {error ? (
          <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <RecriaAnimalList animals={animals} loading={loading} selectedId={selectedId} onSelect={setSelectedId} />
      </div>
      <div>
        {selected ? (
          <section aria-labelledby="recria-health-title" className="space-y-5">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground lg:hidden touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Volver a la lista
            </button>
            <h2
              id="recria-health-title"
              ref={headingRef}
              tabIndex={-1}
              className="font-serif text-xl text-foreground text-balance focus:outline-none"
            >
              Sanidad de {animalNumber(selected)}
            </h2>
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 font-semibold text-foreground">Registrar tratamiento</h3>
              <TreatmentForm
                key={selected.id}
                calfId={selected.id}
                responsable={responsable}
                protocolos={store.protocolos}
                onRecord={async (records, message) => {
                  await store.addTratamientos(selected.id, records, "RECRIA");
                  onMessage(message);
                }}
              />
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-foreground">Historial clínico</h3>
              {store.treatmentsError ? (
                <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  No se pudieron cargar los tratamientos del servidor. {store.treatmentsError}
                </p>
              ) : null}
              <TreatmentHistory
                treatments={clinicalHistory({
                  RECRIA: store.getClinica(selected.id, "RECRIA").tratamientos,
                  GUACHERA: store.getClinica(selected.id, "GUACHERA").tratamientos,
                })}
              />
            </div>
          </section>
        ) : (
          <p className="hidden rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground lg:block">
            Elegí un animal para ver su historial clínico y registrar un tratamiento.
          </p>
        )}
      </div>
    </div>
  );
}
