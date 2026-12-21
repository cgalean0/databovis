import { useMemo, useState } from "react";
import { Pagination, usePagination } from "../../../../components/ui/Pagination";
import AdminLoadStatus from "../../components/AdminLoadStatus";
import { tableClass, tbodyClass, theadClass, titleCell, trClass, valueCell } from "../../components/responsiveTable";
import { useAnimalCosts } from "../hooks/useAnimalCosts";
import { animalRows, formatAmount, type SexFilter } from "./presenters";

const FILTERS: { id: SexFilter; label: string }[] = [
  { id: "TODOS", label: "Todos" },
  { id: "H", label: "Hembras" },
  { id: "M", label: "Machos" },
];

const AMOUNTS = [
  { key: "preparto", label: "Preparto" },
  { key: "guachera", label: "Guachera" },
  { key: "recria", label: "Recría" },
  { key: "total", label: "Total" },
  { key: "adjusted", label: "Ajustado por IPC" },
] as const;

/** Admin › Costos › Por animal: the real cost of each animal by stage (spec 026, AC-01). */
export default function AnimalCostsView() {
  const { records, failed, costs, loading, error, reload } = useAnimalCosts();
  const [sex, setSex] = useState<SexFilter>("TODOS");
  const rows = useMemo(() => animalRows(records, costs, sex), [records, costs, sex]);
  const page = usePagination(rows);
  const incomplete = rows.filter((r) => r.total === null).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Lo que costó cada animal hasta su muerte, su egreso o hoy: leche en Guachera, dosis dadas y dieta de Recría, con los precios de la pestaña
        Precios. El ajustado lleva cada mes a pesos del último IPC cargado.
      </p>

      <AdminLoadStatus loading={loading} error={error} warning={failed ? `No se pudieron leer ${failed} animales; no se muestran.` : null} reload={reload} />

      {!loading && !error && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {rows.length} animales{incomplete > 0 && ` · ${incomplete} con datos incompletos`}
            </p>
            <div role="group" aria-label="Sexo" className="flex gap-1 rounded-xl bg-muted p-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={sex === f.id}
                  onClick={() => {
                    setSex(f.id);
                    page.reset();
                  }}
                  className={`tap-target rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                    sex === f.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {rows.length === 0 ? (
            <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">No hay animales para mostrar.</p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <table className={tableClass}>
                <thead className={theadClass}>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">Animal</th>
                    {AMOUNTS.map((a) => (
                      <th key={a.key} className="px-3 py-2.5 text-right font-medium">{a.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className={tbodyClass}>
                  {page.items.map((row) => (
                    <tr key={row.id} className={trClass}>
                      <td className={titleCell}>
                        <p className="font-mono text-base font-bold tabular-nums text-foreground">{row.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {row.sex === "H" ? "Hembra" : "Macho"} · {row.status}
                        </p>
                        {row.notes.length > 0 && (
                          <ul className="mt-1 space-y-0.5 text-xs text-amber-800">
                            {row.notes.map((note) => <li key={note}>{note}</li>)}
                          </ul>
                        )}
                      </td>
                      {AMOUNTS.map((a) => (
                        <td
                          key={a.key}
                          data-label={a.label}
                          className={`${valueCell} lg:text-right font-mono tabular-nums whitespace-nowrap ${
                            a.key === "total" ? "font-semibold text-foreground" : "text-muted-foreground"
                          } ${row[a.key] === null ? "text-amber-800" : ""}`}
                        >
                          {formatAmount(row[a.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} onPageChange={page.setPage} />
        </>
      )}
    </div>
  );
}
