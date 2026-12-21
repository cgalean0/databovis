import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { animalNumber, formatAnimalId } from "../../../utils/ids";
import { dailyGainLabel, daysInRecria, weightLabel } from "../domain/rules.ts";
import type { RecriaCalf } from "../domain/types.ts";

interface RecriaAnimalListProps {
  animals: RecriaCalf[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** Calves inside recría: identity, days in recría, last weight and daily gain (R-13). */
export default function RecriaAnimalList({
  animals,
  loading,
  selectedId,
  onSelect,
}: RecriaAnimalListProps) {
  const now = new Date();
  const pg = usePagination(animals);
  if (loading) {
    return <p className="text-sm text-muted-foreground">Cargando animales…</p>;
  }
  if (animals.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
        <p className="font-medium text-foreground">No hay animales en Recría.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cuando el veterinario ingrese terneros desde “Listos para ingresar”, aparecen acá.
        </p>
      </div>
    );
  }
  return (
    <>
    <ul aria-label="Animales en Recría" className="space-y-2">
      {pg.items.map((calf) => {
        const selected = calf.id === selectedId;
        const days = daysInRecria(calf.admittedAt, now);
        return (
          <li key={calf.id}>
            <button
              type="button"
              onClick={() => onSelect(calf.id)}
              aria-current={selected ? "true" : undefined}
              className={`w-full rounded-xl border px-4 py-3 text-left transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                selected ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted/50"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="min-w-0 font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">
                  {animalNumber(calf)}
                </span>
                <span className="flex-shrink-0 text-xs text-muted-foreground">
                  {days == null ? "—" : `${days} ${days === 1 ? "día" : "días"} en recría`}
                </span>
              </span>
              <span className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                <span>Botón: {formatAnimalId(calf.senasaId)}</span>
                <span>Último peso: {weightLabel(calf.lastWeightKg)}</span>
                <span>Ganancia: {dailyGainLabel(calf.dailyGainKg)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
    <Pagination page={pg} onPageChange={pg.setPage} label="animales" />
    </>
  );
}
