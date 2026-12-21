import { useState } from "react";
import { PackagePlus, Plus, Trash2 } from "lucide-react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { presentationLabel, type Product } from "../domain/types";
import { formatDate, formatDateTime, todayInputValue } from "../utils/format";
import { EmptyState, Field, FieldErrorSlot, sizedInputClass, FormDialog, inputClass, parseIntInput, primaryButtonClass, useSubmit } from "./common";

export default function IntakesSection() {
  const { state } = usePharmacy();
  const [open, setOpen] = useState(false);
  const intakes = [...(state?.intakes ?? [])].reverse();
  const productName = (id: string) => state?.products.find((p) => p.id === id)?.name ?? "Producto eliminado";

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Mercadería recibida de compras externas.</p>
        <button type="button" className={primaryButtonClass} onClick={() => setOpen(true)}>
          <PackagePlus size={16} aria-hidden="true" /> Registrar ingreso
        </button>
      </div>

      {intakes.length === 0 ? (
        <EmptyState>Todavía no hay ingresos registrados.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {intakes.map((intake) => (
            <li key={intake.id} className="bg-card border border-border rounded-xl p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-foreground">{intake.supplier}</p>
                  <p className="text-xs text-muted-foreground">
                    Remito/Factura <span className="font-mono" translate="no">{intake.documentNumber}</span> · Recibido {formatDate(intake.receivedAt)}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground text-right">
                  {intake.actor.name}
                  <br />
                  {formatDateTime(intake.createdAt)}
                </p>
              </div>
              <ul className="mt-3 divide-y divide-border border-t border-border">
                {intake.items.map((item) => (
                  <li key={item.productId} className="flex justify-between py-1.5 text-sm">
                    <span className="text-foreground">{productName(item.productId)}</span>
                    <span className="font-mono font-bold text-emerald-700">+{item.quantity}</span>
                  </li>
                ))}
              </ul>
              {intake.notes && <p className="mt-2 text-xs text-muted-foreground">{intake.notes}</p>}
            </li>
          ))}
        </ul>
      )}

      {open && <IntakeFormDialog products={(state?.products ?? []).filter((p) => p.active)} onClose={() => setOpen(false)} />}
    </div>
  );
}

interface Line {
  key: number;
  productId: string;
  quantity: string;
}

function IntakeFormDialog({ products, onClose }: { products: Product[]; onClose: () => void }) {
  const { run, announce } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  const [supplier, setSupplier] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [receivedAt, setReceivedAt] = useState(todayInputValue());
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([{ key: 1, productId: "", quantity: "" }]);
  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name, "es"));

  const updateLine = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const onSubmit = async () => {
    const items = lines
      .filter((l) => l.productId)
      .map((l) => ({ productId: l.productId, quantity: parseIntInput(l.quantity) }));
    const saved = await submit(() =>
      run((repo, actor) => repo.registerIntake({ supplier, documentNumber, receivedAt, notes, items }, actor)),
    );
    if (saved) {
      onClose();
      announce(`Ingreso ${saved.documentNumber} registrado.`);
    }
  };

  return (
    <FormDialog
      open
      wide
      onOpenChange={(open) => !open && onClose()}
      title="Registrar ingreso de compra"
      description="Suma stock y queda registrado en los movimientos."
      error={error}
      errorField={errorField}
      busy={busy}
      submitLabel="Registrar ingreso"
      onSubmit={onSubmit}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <Field label="Proveedor" htmlFor="in-supplier" name="supplier">
            <input id="in-supplier" name="in-supplier" className={inputClass} value={supplier} onChange={(e) => setSupplier(e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="N.º de remito o factura" htmlFor="in-doc" name="documentNumber">
            <input id="in-doc" name="in-doc" spellCheck={false} translate="no" className={inputClass} value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} />
          </Field>
        </div>
        <Field label="Fecha de recepción" htmlFor="in-date" name="receivedAt">
          <input id="in-date" name="in-date" type="date" className={inputClass} value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} />
        </Field>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-foreground mb-1">Productos recibidos</legend>
        {lines.map((line, index) => (
          <div key={line.key} className="flex flex-wrap gap-2 sm:flex-nowrap">
            <select
              name={`intake-product-${index}`}
              aria-label={`Producto ${index + 1}`}
              className={`${inputClass} min-w-0 basis-full sm:basis-0 sm:flex-1`}
              value={line.productId}
              onChange={(e) => updateLine(line.key, { productId: e.target.value })}
            >
              <option value="">Elegí un producto…</option>
              {sorted.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {presentationLabel(p)}
                </option>
              ))}
            </select>
            <input
              name={`intake-qty-${index}`}
              aria-label={`Cantidad ${index + 1}`}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              placeholder="Ej.: 6"
              className={`${sizedInputClass} w-24 shrink-0`}
              value={line.quantity}
              onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
            />
            <button
              type="button"
              aria-label={`Quitar producto ${index + 1}`}
              className="tap-target rounded-lg px-2 text-muted-foreground hover:bg-muted disabled:opacity-40"
              onClick={() => setLines((ls) => ls.filter((l) => l.key !== line.key))}
              disabled={lines.length === 1}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="tap-target inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary hover:bg-muted"
          onClick={() => setLines((ls) => [...ls, { key: Math.max(...ls.map((l) => l.key)) + 1, productId: "", quantity: "" }])}
        >
          <Plus size={15} aria-hidden="true" /> Agregar producto
        </button>
        <FieldErrorSlot name="items" />
      </fieldset>

      <Field label="Observaciones (opcional)" htmlFor="in-notes">
        <textarea id="in-notes" name="in-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </FormDialog>
  );
}
