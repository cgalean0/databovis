import { useMemo, useState } from "react";
import { Pencil, Plus, Power, SlidersHorizontal } from "lucide-react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { isLowStock } from "../domain/shortages";
import {
  CATEGORY_LABELS,
  PRESENTATION_LABELS,
  PRESENTATION_TYPES,
  PRODUCT_CATEGORIES,
  presentationLabel,
  type Product,
  type ProductCategory,
  type ProductInput,
} from "../domain/types";
import {
  EmptyState,
  ErrorText,
  Field,
  FormDialog,
  inputClass,
  compactInputClass,
  parseIntInput,
  primaryButtonClass,
  SearchInput,
  useSubmit,
} from "./common";

function StockCell({ product }: { product: Product }) {
  const low = isLowStock(product);
  return (
    <span className={`font-mono font-bold ${low ? "text-red-700" : "text-foreground"}`}>
      {product.stock}
      <span className="font-normal text-muted-foreground"> / mín. {product.minStock}</span>
    </span>
  );
}

export default function ProductsSection() {
  const { state, run, announce } = usePharmacy();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ProductCategory | "">("");
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [adjusting, setAdjusting] = useState<Product | null>(null);
  const toggle = useSubmit();

  const products = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state?.products ?? [])
      .filter((p) => showInactive || p.active)
      .filter((p) => !category || p.category === category)
      .filter(
        (p) =>
          !q ||
          [p.name, p.activeIngredient, p.code, p.laboratory].some((field) => field.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [state, query, category, showInactive]);

  const toggleActive = async (product: Product) => {
    const updated = await toggle.submit(() =>
      run((repo, actor) => repo.setProductActive(product.id, !product.active, actor)),
    );
    if (updated) announce(`${updated.name} ${updated.active ? "activado" : "desactivado"}.`);
  };

  return (
    <div className="space-y-4 max-w-6xl">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar por nombre, principio activo o código…" />
        <select
          aria-label="Filtrar por categoría"
          value={category}
          onChange={(e) => setCategory(e.target.value as ProductCategory | "")}
          className={`${compactInputClass}`}
        >
          <option value="">Todas las categorías</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-muted-foreground px-1">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Ver inactivos
        </label>
        <button type="button" className={`${primaryButtonClass} ml-auto`} onClick={() => setEditing("new")}>
          <Plus size={16} aria-hidden="true" /> Nuevo producto
        </button>
      </div>
      <ErrorText message={toggle.error} />

      {products.length === 0 ? (
        <EmptyState>No hay productos que coincidan.</EmptyState>
      ) : (
        <>
          {/* Desktop / tablet table */}
          <div className="hidden md:block bg-card border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Código</th>
                  <th className="px-4 py-2.5 font-semibold">Producto</th>
                  <th className="px-4 py-2.5 font-semibold">Presentación</th>
                  <th className="px-4 py-2.5 font-semibold hidden lg:table-cell">Categoría</th>
                  <th className="px-4 py-2.5 font-semibold">Stock</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((p) => (
                  <tr key={p.id} className={p.active ? "" : "opacity-55"}>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground whitespace-nowrap" translate="no">{p.code}</td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.activeIngredient} · {p.laboratory}
                        {!p.active && " · Inactivo"}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{presentationLabel(p)}</td>
                    <td className="px-4 py-2.5 text-muted-foreground hidden lg:table-cell">{CATEGORY_LABELS[p.category]}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <StockCell product={p} />
                    </td>
                    <td className="px-4 py-2.5">
                      <RowActions
                        product={p}
                        busy={toggle.busy}
                        onEdit={() => setEditing(p)}
                        onAdjust={() => setAdjusting(p)}
                        onToggle={() => toggleActive(p)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="md:hidden space-y-2">
            {products.map((p) => (
              <li key={p.id} className={`bg-card border border-border rounded-xl p-3 ${p.active ? "" : "opacity-55"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-muted-foreground" translate="no">{p.code}</p>
                    <p className="font-semibold text-foreground">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {presentationLabel(p)} · {CATEGORY_LABELS[p.category]}
                      {!p.active && " · Inactivo"}
                    </p>
                  </div>
                  <div className="text-right text-sm shrink-0">
                    <StockCell product={p} />
                  </div>
                </div>
                <div className="mt-2 border-t border-border pt-2">
                  <RowActions
                    product={p}
                    busy={toggle.busy}
                    onEdit={() => setEditing(p)}
                    onAdjust={() => setAdjusting(p)}
                    onToggle={() => toggleActive(p)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing && (
        <ProductFormDialog product={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
      {adjusting && <AdjustStockDialog product={adjusting} onClose={() => setAdjusting(null)} />}
    </div>
  );
}

function RowActions({
  product,
  busy,
  onEdit,
  onAdjust,
  onToggle,
}: {
  product: Product;
  busy: boolean;
  onEdit: () => void;
  onAdjust: () => void;
  onToggle: () => void;
}) {
  const iconButton =
    "tap-target inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50";
  // Mobile cards and wide desktop show labels; the tablet table shows icons only.
  const labelClass = "md:hidden xl:inline";
  return (
    <div className="flex justify-end gap-1">
      <button type="button" className={iconButton} onClick={onEdit} aria-label={`Editar ${product.name}`} title="Editar">
        <Pencil size={14} aria-hidden="true" /> <span className={labelClass}>Editar</span>
      </button>
      <button type="button" className={iconButton} onClick={onAdjust} disabled={!product.active} aria-label={`Ajustar stock de ${product.name}`} title="Ajustar stock">
        <SlidersHorizontal size={14} aria-hidden="true" /> <span className={labelClass}>Ajustar</span>
      </button>
      <button type="button" className={iconButton} onClick={onToggle} disabled={busy} aria-label={`${product.active ? "Desactivar" : "Activar"} ${product.name}`} title={product.active ? "Desactivar" : "Activar"}>
        <Power size={14} aria-hidden="true" /> <span className={labelClass}>{product.active ? "Desactivar" : "Activar"}</span>
      </button>
    </div>
  );
}

function ProductFormDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { run } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  const [form, setForm] = useState({
    name: product?.name ?? "",
    activeIngredient: product?.activeIngredient ?? "",
    presentationType: product?.presentationType ?? "FRASCO",
    presentationContent: product?.presentationContent ?? "",
    laboratory: product?.laboratory ?? "",
    category: product?.category ?? "ANTIBIOTICO",
    minStock: String(product?.minStock ?? 0),
    initialStock: "0",
  });
  const set = (field: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  const onSubmit = async () => {
    const input: ProductInput = {
      name: form.name,
      activeIngredient: form.activeIngredient,
      presentationType: form.presentationType as ProductInput["presentationType"],
      presentationContent: form.presentationContent,
      laboratory: form.laboratory,
      category: form.category as ProductCategory,
      minStock: parseIntInput(form.minStock),
    };
    const saved = await submit(() =>
      run((repo, actor) =>
        product
          ? repo.updateProduct(product.id, input, actor)
          : repo.createProduct({ ...input, initialStock: parseIntInput(form.initialStock) }, actor),
      ),
    );
    if (saved) onClose();
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={product ? `Editar ${product.code}` : "Nuevo producto"}
      description={product ? "Los cambios no modifican el stock." : "El código se genera automáticamente."}
      error={error}
      errorField={errorField}
      busy={busy}
      submitLabel={product ? "Guardar cambios" : "Dar de alta"}
      onSubmit={onSubmit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Nombre comercial" htmlFor="pf-name" name="name">
            <input id="pf-name" name="pf-name" className={inputClass} value={form.name} onChange={(e) => set("name")(e.target.value)} />
          </Field>
        </div>
        <Field label="Principio activo" htmlFor="pf-active">
          <input id="pf-active" name="pf-active" className={inputClass} value={form.activeIngredient} onChange={(e) => set("activeIngredient")(e.target.value)} />
        </Field>
        <Field label="Laboratorio" htmlFor="pf-lab">
          <input id="pf-lab" name="pf-lab" className={inputClass} value={form.laboratory} onChange={(e) => set("laboratory")(e.target.value)} />
        </Field>
        <Field label="Presentación" htmlFor="pf-ptype">
          <select id="pf-ptype" name="pf-ptype" className={inputClass} value={form.presentationType} onChange={(e) => set("presentationType")(e.target.value)}>
            {PRESENTATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {PRESENTATION_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Contenido" htmlFor="pf-pcontent" hint="Ej.: 100 ml, 50 dosis">
          <input id="pf-pcontent" name="pf-pcontent" className={inputClass} value={form.presentationContent} onChange={(e) => set("presentationContent")(e.target.value)} />
        </Field>
        <Field label="Categoría" htmlFor="pf-cat">
          <select id="pf-cat" name="pf-cat" className={inputClass} value={form.category} onChange={(e) => set("category")(e.target.value)}>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Stock mínimo" htmlFor="pf-min" name="minStock" hint="En unidades de presentación">
          <input id="pf-min" name="pf-min" type="number" min={0} step={1} inputMode="numeric" className={inputClass} value={form.minStock} onChange={(e) => set("minStock")(e.target.value)} />
        </Field>
        {!product && (
          <Field label="Stock inicial" htmlFor="pf-initial" name="initialStock" hint="Queda registrado como ajuste">
            <input id="pf-initial" name="pf-initial" type="number" min={0} step={1} inputMode="numeric" className={inputClass} value={form.initialStock} onChange={(e) => set("initialStock")(e.target.value)} />
          </Field>
        )}
      </div>
    </FormDialog>
  );
}

function AdjustStockDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { run } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  const [newStock, setNewStock] = useState(String(product.stock));
  const [reason, setReason] = useState("");

  const onSubmit = async () => {
    const saved = await submit(() =>
      run((repo, actor) =>
        repo.adjustStock({ productId: product.id, newStock: parseIntInput(newStock), reason }, actor),
      ),
    );
    if (saved) onClose();
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Ajustar stock · ${product.name}`}
      description={`Stock actual: ${product.stock}. Cargá el stock contado.`}
      error={error}
      errorField={errorField}
      busy={busy}
      submitLabel="Registrar ajuste"
      onSubmit={onSubmit}
    >
      <Field label="Stock contado" htmlFor="adj-stock" name="newStock">
        <input id="adj-stock" name="adj-stock" type="number" min={0} step={1} inputMode="numeric" className={inputClass} value={newStock} onChange={(e) => setNewStock(e.target.value)} />
      </Field>
      <Field label="Motivo" htmlFor="adj-reason" name="reason">
        <input id="adj-reason" name="adj-reason" className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: frasco roto, conteo físico…" />
      </Field>
    </FormDialog>
  );
}
