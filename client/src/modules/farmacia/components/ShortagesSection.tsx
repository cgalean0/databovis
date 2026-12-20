import { useMemo, useState } from "react";
import { FileDown, FileText, Plus, Printer, Trash2 } from "lucide-react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { computeShortages, shortageDocToCsv } from "../domain/shortages";
import { presentationLabel, type ShortageDoc } from "../domain/types";
import { downloadText } from "../utils/download";
import { formatDateTime } from "../utils/format";
import { EmptyState, ErrorText, inputClass, parseIntInput, sizedInputClass, primaryButtonClass, secondaryButtonClass, useSubmit } from "./common";

export function downloadShortageCsv(doc: ShortageDoc): void {
  downloadText(shortageDocToCsv(doc), `${doc.number}-faltantes.csv`, "text/csv;charset=utf-8");
}

interface ShortagesSectionProps {
  onOpenDoc: (doc: ShortageDoc) => void;
}

export default function ShortagesSection({ onOpenDoc }: ShortagesSectionProps) {
  const { state, run } = usePharmacy();
  const { busy, error, submit } = useSubmit();
  const products = useMemo(() => state?.products ?? [], [state]);

  // Draft lines start from the current shortages with the suggested quantity.
  const [draft, setDraft] = useState<{ productId: string; quantity: string }[]>(() =>
    computeShortages(products).map((s) => ({ productId: s.product.id, quantity: String(s.suggestedQty) })),
  );
  const [toAdd, setToAdd] = useState("");

  const byId = new Map(products.map((p) => [p.id, p]));
  const addable = products
    .filter((p) => p.active && !draft.some((d) => d.productId === p.id))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  const docs = [...(state?.shortageDocs ?? [])].reverse();

  const resetDraft = () =>
    setDraft(computeShortages(products).map((s) => ({ productId: s.product.id, quantity: String(s.suggestedQty) })));

  const generate = async () => {
    const doc = await submit(() =>
      run((repo, actor) =>
        repo.createShortageDoc(
          draft.map((d) => ({ productId: d.productId, quantity: parseIntInput(d.quantity) })),
          actor,
        ),
      ),
    );
    if (doc) onOpenDoc(doc);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <section className="bg-card border border-border rounded-xl overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border">
          <div>
            <h2 className="font-semibold text-sm text-foreground text-balance">Nuevo documento de faltantes</h2>
            <p className="text-xs text-muted-foreground">
              Productos bajo stock mínimo. Ajustá las cantidades a pedir antes de generarlo.
            </p>
          </div>
          <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={resetDraft}>
            Recalcular faltantes
          </button>
        </header>

        {draft.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">No hay faltantes. Podés agregar productos a mano.</p>
        ) : (
          <ul className="divide-y divide-border">
            {draft.map((line, index) => {
              const product = byId.get(line.productId);
              if (!product) return null;
              return (
                <li key={line.productId} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {presentationLabel(product)} · stock <span className="font-mono">{product.stock}</span> / mín.{" "}
                      <span className="font-mono">{product.minStock}</span>
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    A pedir
                    <input
                      name={`shortage-qty-${line.productId}`}
                      autoComplete="off"
                      type="number"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      aria-label={`Cantidad a pedir de ${product.name}`}
                      className={`${sizedInputClass} w-20 shrink-0`}
                      value={line.quantity}
                      onChange={(e) =>
                        setDraft((d) => d.map((l, i) => (i === index ? { ...l, quantity: e.target.value } : l)))
                      }
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Quitar ${product.name}`}
                    className="tap-target rounded-lg px-2 text-muted-foreground hover:bg-muted"
                    onClick={() => setDraft((d) => d.filter((_, i) => i !== index))}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
          <select name="shortage-add-product" aria-label="Agregar producto" className={`${inputClass} flex-1 min-w-[12rem]`} value={toAdd} onChange={(e) => setToAdd(e.target.value)}>
            <option value="">Agregar otro producto…</option>
            {addable.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {presentationLabel(p)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={!toAdd}
            onClick={() => {
              setDraft((d) => [...d, { productId: toAdd, quantity: "1" }]);
              setToAdd("");
            }}
          >
            <Plus size={15} aria-hidden="true" /> Agregar
          </button>
          <button type="button" className={`${primaryButtonClass} sm:ml-auto`} disabled={busy || draft.length === 0} onClick={generate}>
            <FileText size={16} aria-hidden="true" /> {busy ? "Generando…" : "Generar documento"}
          </button>
        </div>
        <div className="px-4 pb-3 empty:hidden">
          <ErrorText message={error} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-sm text-foreground text-balance">Documentos generados</h2>
        {docs.length === 0 ? (
          <EmptyState>Todavía no se generó ningún documento.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {docs.map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center gap-3 bg-card border border-border rounded-xl px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-bold text-foreground" translate="no">{doc.number}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.items.length} productos · {doc.actor.name} · {formatDateTime(doc.createdAt)}
                  </p>
                </div>
                <button type="button" className={secondaryButtonClass} onClick={() => onOpenDoc(doc)}>
                  <Printer size={15} aria-hidden="true" /> Ver / PDF
                </button>
                <button type="button" className={secondaryButtonClass} onClick={() => downloadShortageCsv(doc)}>
                  <FileDown size={15} aria-hidden="true" /> CSV
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
