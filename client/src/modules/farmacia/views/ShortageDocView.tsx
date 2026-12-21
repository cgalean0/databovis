import { ArrowLeft, FileDown, Printer } from "lucide-react";
import type { ShortageDoc } from "../domain/types";
import { downloadShortageCsv } from "../components/ShortagesSection";
import { formatDateTime } from "../utils/format";

interface ShortageDocViewProps {
  doc: ShortageDoc;
  onBack: () => void;
}

/** Printable shortage document; "Imprimir / PDF" uses the browser print dialog (save as PDF). */
export default function ShortageDocView({ doc, onBack }: ShortageDocViewProps) {
  const total = doc.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <div className="min-h-screen bg-muted/40 print:bg-white">
      <header className="bg-primary sticky top-0 z-10 shadow-sm print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-3">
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
            onClick={() => downloadShortageCsv(doc)}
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

      <main className="mx-auto max-w-4xl p-3 sm:p-6 print:max-w-none print:p-0">
        <article className="bg-white text-neutral-900 shadow-xl rounded-xl p-5 sm:p-10 print:shadow-none print:rounded-none print:p-0">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-neutral-900 pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">Databovis · Campo “La Mascota”</p>
              <h1 className="font-serif text-2xl font-bold text-balance">Pedido de faltantes de farmacia</h1>
              <p className="text-sm text-neutral-600">Para la oficina central</p>
            </div>
            <dl className="text-sm text-right">
              <div>
                <dt className="inline text-neutral-500">Documento </dt>
                <dd className="inline font-mono font-bold" translate="no">{doc.number}</dd>
              </div>
              <div>
                <dt className="inline text-neutral-500">Fecha </dt>
                <dd className="inline">{formatDateTime(doc.createdAt)}</dd>
              </div>
              <div>
                <dt className="inline text-neutral-500">Solicita </dt>
                <dd className="inline">{doc.actor.name}</dd>
              </div>
            </dl>
          </div>

          <div className="overflow-x-auto">
            <table className="mt-6 w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-400 text-left text-xs uppercase tracking-wide text-neutral-600">
                  <th className="py-2 pr-3 font-semibold">Código</th>
                  <th className="py-2 pr-3 font-semibold">Producto</th>
                  <th className="py-2 pr-3 font-semibold">Presentación</th>
                  <th className="py-2 pr-3 font-semibold">Laboratorio</th>
                  <th className="py-2 pr-3 font-semibold text-right">Stock</th>
                  <th className="py-2 pr-3 font-semibold text-right">Mínimo</th>
                  <th className="py-2 font-semibold text-right">A pedir</th>
                </tr>
              </thead>
              <tbody>
                {doc.items.map((item) => (
                  <tr key={item.productId} className="border-b border-neutral-200 align-top">
                    <td className="py-2 pr-3 font-mono text-xs" translate="no">{item.code}</td>
                    <td className="py-2 pr-3">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-neutral-500">
                        {item.activeIngredient} · {item.category}
                      </p>
                    </td>
                    <td className="py-2 pr-3">{item.presentation}</td>
                    <td className="py-2 pr-3">{item.laboratory}</td>
                    <td className="py-2 pr-3 text-right font-mono">{item.stock}</td>
                    <td className="py-2 pr-3 text-right font-mono">{item.minStock}</td>
                    <td className="py-2 text-right font-mono font-bold">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={6} className="pt-3 text-right text-xs uppercase tracking-wide text-neutral-600">
                    Total de unidades
                  </td>
                  <td className="pt-3 text-right font-mono font-bold">{total}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <p className="mt-6 text-xs text-neutral-500">
            Cantidades expresadas en unidades de presentación. Documento generado desde la farmacia central.
          </p>
          <div className="mt-16 grid grid-cols-2 gap-10 text-center text-xs text-neutral-600">
            <div className="border-t border-neutral-400 pt-2">Firma encargado de farmacia</div>
            <div className="border-t border-neutral-400 pt-2">Recibido oficina central</div>
          </div>
        </article>
      </main>
    </div>
  );
}
