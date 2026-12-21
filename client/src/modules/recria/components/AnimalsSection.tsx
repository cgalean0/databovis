import { useState, type ReactNode } from "react";
import type { Pen, RecriaCalf } from "../domain/types.ts";
import RecriaAnimalDetail from "./RecriaAnimalDetail";
import RecriaAnimalList from "./RecriaAnimalList";

interface AnimalsSectionProps {
  animals: RecriaCalf[];
  loading: boolean;
  error: string | null;
  performedBy: string;
  onWeighed: (message: string) => void | Promise<void>;
  /** Vet-only: pens and refresh callback enable moving the selected calf. */
  pens?: Pen[];
  onMoved?: (message: string) => void | Promise<void>;
  /** Vet-only actions for the selected calf (death, exit). */
  renderActions?: (calf: RecriaCalf) => ReactNode;
  /** Calf to open on mount, e.g. when arriving from an alert (spec 022 R-06). */
  initialSelectedId?: string | null;
}

/** List + detail of the calves in recría; on small screens the detail replaces the list. */
export default function AnimalsSection({
  animals,
  loading,
  error,
  performedBy,
  onWeighed,
  pens,
  onMoved,
  renderActions,
  initialSelectedId = null,
}: AnimalsSectionProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  // Derived in render: a calf that left recría (death/exit) simply stops matching.
  const selected = animals.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className={selected ? "hidden lg:block" : undefined}>
        <h2 className="mb-3 font-serif text-xl text-foreground">Animales</h2>
        {error ? (
          <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <RecriaAnimalList animals={animals} loading={loading} selectedId={selectedId} onSelect={setSelectedId} />
      </div>
      <div>
        {selected ? (
          <RecriaAnimalDetail
            key={selected.id}
            calf={selected}
            performedBy={performedBy}
            onWeighed={onWeighed}
            onBack={() => setSelectedId(null)}
            pens={pens}
            onMoved={onMoved}
            actions={renderActions?.(selected)}
          />
        ) : (
          <p className="hidden rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground lg:block">
            Elegí un animal para ver su historial y registrar un pesaje.
          </p>
        )}
      </div>
    </div>
  );
}
