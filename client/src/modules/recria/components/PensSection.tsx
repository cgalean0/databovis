import { useState } from "react";
import { ALERT } from "./formStyles";
import { kgLabel } from "../domain/pens.ts";
import type { Diet, Pen, RecriaCalf } from "../domain/types.ts";
import DietCreateForm from "./DietCreateForm";
import PenDetail, { lastReadingLabel } from "./PenDetail";
import { useStaffName } from "../hooks/useStaffName";

interface PensSectionProps {
  pens: Pen[];
  diets: Diet[];
  animals: RecriaCalf[];
  loading: boolean;
  error: string | null;
  performedBy: string;
  onChanged: (message: string) => void | Promise<void>;
}

/** "Corrales": the 12 pens with diet, animals, daily ration and last reading; pick one for its detail. */
export default function PensSection({
  pens,
  diets,
  animals,
  loading,
  error,
  performedBy,
  onChanged,
}: PensSectionProps) {
  const nameOf = useStaffName();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showDiets, setShowDiets] = useState(false);
  const selected = pens.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,4fr)]">
      <div className={selected ? "hidden lg:block" : undefined}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl text-foreground">Corrales</h2>
          <button
            type="button"
            onClick={() => setShowDiets((v) => !v)}
            aria-expanded={showDiets}
            aria-controls="diets-panel"
            className="min-h-11 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Dietas ({diets.length})
          </button>
        </div>
        {showDiets ? (
          <div id="diets-panel" className="mb-4 space-y-3 rounded-xl border border-border bg-card p-4">
            <h3 className="font-semibold text-foreground">Nueva dieta</h3>
            <DietCreateForm performedBy={performedBy} onSaved={onChanged} />
            {diets.length > 0 ? (
              <ul aria-label="Dietas cargadas" className="space-y-1 border-t border-border pt-3 text-sm">
                {diets.map((d) => (
                  <li key={d.id} className="flex justify-between gap-3">
                    <span>{d.name}</span>
                    <span className="tabular-nums text-muted-foreground">{kgLabel(d.kgPerAnimalPerDay)}/animal/día</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        {error ? <p role="alert" className={`mb-3 ${ALERT}`}>{error}</p> : null}
        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando corrales…</p>
        ) : (
          <ul aria-label="Corrales de Recría" className="grid gap-2 sm:grid-cols-2">
            {pens.map((pen) => {
              const active = pen.id === selectedId;
              return (
                <li key={pen.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(pen.id)}
                    aria-pressed={active}
                    className={`w-full rounded-xl border p-3 text-left touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                      active ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted"
                    }`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-foreground">{pen.name}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {pen.animals} {pen.animals === 1 ? "animal" : "animales"}
                      </span>
                    </span>
                    <span className="mt-1 block text-sm text-foreground">{pen.diet?.name ?? "Sin dieta"}</span>
                    <span className="block text-sm tabular-nums text-muted-foreground">
                      {pen.diet ? `${kgLabel(pen.kgPerAnimalPerDay)}/animal/día · ` : ""}
                      Ración del día: {kgLabel(pen.dailyRationKg)}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Última lectura: {lastReadingLabel(pen, nameOf)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div>
        {selected ? (
          <PenDetail
            key={selected.id}
            pen={selected}
            diets={diets}
            animals={animals}
            performedBy={performedBy}
            onBack={() => setSelectedId(null)}
            onChanged={onChanged}
          />
        ) : (
          <p className="hidden rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground lg:block">
            Elegí un corral para ver sus animales, cambiar la ración y registrar lecturas.
          </p>
        )}
      </div>
    </div>
  );
}
