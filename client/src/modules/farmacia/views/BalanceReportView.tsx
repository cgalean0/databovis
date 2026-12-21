import { ArrowLeft, FileDown, Printer } from "lucide-react";
import type { Balance, BalanceLineSummary } from "../domain/types";
import { balancePeriodLabel, downloadBalanceCsv } from "../components/BalancesSection";
import { formatDateTime } from "../utils/format";

interface BalanceReportViewProps {
  balance: Balance;
  onBack: () => void;
}

const COLUMNS: { key: keyof BalanceLineSummary; label: string }[] = [
  { key: "opening", label: "Inicial" },
  { key: "intakes", label: "Ingresos" },
  { key: "orders", label: "Egresos" },
  { key: "adjustments", label: "Ajustes" },
  { key: "system", label: "Sistema" },
  { key: "counted", label: "Contado" },
  { key: "difference", label: "Dif." },
];

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Printable report of a closed balance; "Imprimir / PDF" uses the browser print dialog. */
export default function BalanceReportView({ balance, onBack }: BalanceReportViewProps) {
  const totals = Object.fromEntries(
    COLUMNS.map(({ key }) => [key, balance.lines.reduce((sum, l) => sum + (l.summary?.[key] ?? 0), 0)]),
  ) as Record<keyof BalanceLineSummary, number>;
  const differences = balance.lines.filter((l) => l.summary && l.summary.difference !== 0).length;

  return (
    <div className="min-h-screen bg-muted/40 print:bg-white">
      <header className="bg-primary sticky top-0 z-10 shadow-sm print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
          <button
            type="button"
            onClick={onBack}
            className="tap-target inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-white/10"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Volver
          </button>
          <span className="flex-1" />
          <button
            type="button"
            onClick={() => downloadBalanceCsv(balance)}
            className="tap-target inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-white/20"
          >
            <FileDown size={16} aria-hidden="true" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-primary hover:bg-white/90"
          >
            <Printer size={16} aria-hidden="true" /> Imprimir / PDF
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-3 sm:p-6 print:max-w-none print:p-0">
        <article className="bg-white text-neutral-900 shadow-xl rounded-xl p-5 sm:p-10 print:shadow-none print:rounded-none print:p-0">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-neutral-900 pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">Databovis · Campo “La Mascota”</p>
              <h1 className="font-serif text-2xl font-bold text-balance">Balance de farmacia</h1>
              <p className="text-sm text-neutral-600">{balancePeriodLabel(balance)}</p>
            </div>
            <dl className="text-sm text-right">
              <div>
                <dt className="inline text-neutral-500">Balance </dt>
                <dd className="inline font-mono font-bold" translate="no">
                  {balance.number}
                </dd>
              </div>
              <div>
                <dt className="inline text-neutral-500">Cierre </dt>
                <dd className="inline">{balance.closedAt ? formatDateTime(balance.closedAt) : "—"}</dd>
              </div>
              <div>
                <dt className="inline text-neutral-500">Responsable </dt>
                <dd className="inline">{balance.closedBy?.name ?? balance.openedBy.name}</dd>
              </div>
            </dl>
          </div>

          <p className="mt-4 text-sm">
            {balance.lines.length} productos contados ·{" "}
            <strong>{differences === 0 ? "sin diferencias" : `${differences} con diferencia (neto ${signed(totals.difference)})`}</strong>
          </p>

          <div className="overflow-x-auto">
            <table className="mt-4 w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-400 text-left text-xs uppercase tracking-wide text-neutral-600">
                  <th className="py-2 pr-3 font-semibold">Código</th>
                  <th className="py-2 pr-3 font-semibold">Producto</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className="py-2 pl-2 font-semibold text-right">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {balance.lines.map((line) => (
                  <tr key={line.productId} className="border-b border-neutral-200 align-top">
                    <td className="py-2 pr-3 font-mono text-xs" translate="no">
                      {line.code}
                    </td>
                    <td className="py-2 pr-3">
                      <p className="font-medium">{line.name}</p>
                      <p className="text-xs text-neutral-500">{line.presentation}</p>
                    </td>
                    {COLUMNS.map(({ key }) => {
                      const value = line.summary?.[key] ?? 0;
                      const isDiff = key === "difference";
                      return (
                        <td
                          key={key}
                          className={`py-2 pl-2 text-right font-mono tabular-nums ${
                            isDiff ? (value === 0 ? "text-neutral-400" : "font-bold text-amber-800") : ""
                          }`}
                        >
                          {key === "adjustments" || isDiff ? signed(value) : value}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td colSpan={2} className="pt-3 text-right text-xs uppercase tracking-wide text-neutral-600">
                    Totales
                  </td>
                  {COLUMNS.map(({ key }) => (
                    <td key={key} className="pt-3 pl-2 text-right font-mono tabular-nums">
                      {key === "adjustments" || key === "difference" ? signed(totals[key]) : totals[key]}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>

          <p className="mt-6 text-xs text-neutral-500">
            Unidades de presentación. Inicial + ingresos − egresos + ajustes = sistema. La diferencia (contado − sistema)
            se registró como ajuste “Balance {balance.number}”.
          </p>
          <div className="mt-16 grid grid-cols-2 gap-10 text-center text-xs text-neutral-600">
            <div className="border-t border-neutral-400 pt-2">Firma encargado de farmacia</div>
            <div className="border-t border-neutral-400 pt-2">Control administración</div>
          </div>
        </article>
      </main>
    </div>
  );
}
