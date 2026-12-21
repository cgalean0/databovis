import { LogIn } from "lucide-react";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { formatAnimalId } from "../../../utils/ids";
import type { ReadyCalf } from "../domain/types.ts";

interface ReadyToAdmitListProps {
  ready: ReadyCalf[];
  loading: boolean;
  onAdmit: (calf: ReadyCalf) => void;
}

/** Calves that left guachera and wait for the recría vet to admit them. */
export default function ReadyToAdmitList({ ready, loading, onAdmit }: ReadyToAdmitListProps) {
  const pg = usePagination(ready);
  if (loading) {
    return <p className="text-sm text-muted-foreground">Cargando terneros…</p>;
  }
  if (ready.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
        <p className="font-medium text-foreground">No hay terneros listos para ingresar.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Aparecen acá cuando Guachera registra el egreso de un ternero.
        </p>
      </div>
    );
  }
  return (
    <>
    <ul aria-label="Terneros listos para ingresar" className="space-y-2">
      {pg.items.map((calf) => {
        const name = calf.caravana || formatAnimalId(calf.senasaId);
        return (
          <li
            key={calf.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">{name}</p>
              <p className="truncate text-xs text-muted-foreground">
                SENASA {formatAnimalId(calf.senasaId)} · {calf.sex === "M" ? "Macho" : "Hembra"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAdmit(calf)}
              aria-label={`Ingresar ${name} a Recría`}
              className="inline-flex min-h-11 flex-shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <LogIn size={15} aria-hidden="true" />
              Ingresar
            </button>
          </li>
        );
      })}
    </ul>
    <Pagination page={pg} onPageChange={pg.setPage} label="terneros" />
    </>
  );
}
