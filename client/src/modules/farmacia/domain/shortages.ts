import {
  findProduct,
  formatNumber,
  normalizeLines,
  PharmacyError,
  requireRole,
  type CommandContext,
  type CommandResult,
} from "./rules.ts";
import {
  CATEGORY_LABELS,
  presentationLabel,
  type Actor,
  type PharmacyState,
  type Product,
  type QuantityLine,
  type ShortageDoc,
} from "./types.ts";

export interface ShortageSuggestion {
  product: Product;
  suggestedQty: number;
}

/** An active product is short when its stock is strictly below the minimum. */
export function isLowStock(product: Product): boolean {
  return product.active && product.stock < product.minStock;
}

export function computeShortages(products: Product[]): ShortageSuggestion[] {
  return products
    .filter(isLowStock)
    .map((product) => ({ product, suggestedQty: product.minStock - product.stock }));
}

export function createShortageDoc(
  state: PharmacyState,
  lines: QuantityLine[],
  actor: Actor,
  ctx: CommandContext,
): CommandResult<ShortageDoc> {
  requireRole(actor, "ENCARGADO_FARMACIA");
  const items = normalizeLines(lines).map((line) => {
    const product = findProduct(state, line.productId);
    if (!product.active) throw new PharmacyError(`El producto ${product.name} está inactivo.`);
    return {
      productId: product.id,
      code: product.code,
      name: product.name,
      activeIngredient: product.activeIngredient,
      presentation: presentationLabel(product),
      laboratory: product.laboratory,
      category: CATEGORY_LABELS[product.category],
      stock: product.stock,
      minStock: product.minStock,
      quantity: line.quantity,
    };
  });
  const counter = state.counters.shortageDoc + 1;
  const doc: ShortageDoc = {
    id: ctx.newId(),
    number: formatNumber("FAL", counter),
    items,
    actor,
    createdAt: ctx.now,
  };
  return {
    state: {
      ...state,
      shortageDocs: [...state.shortageDocs, doc],
      counters: { ...state.counters, shortageDoc: counter },
    },
    value: doc,
  };
}

const CSV_HEADER = [
  "Código",
  "Producto",
  "Principio activo",
  "Presentación",
  "Laboratorio",
  "Categoría",
  "Stock actual",
  "Stock mínimo",
  "Cantidad a pedir",
];

function csvField(value: string | number): string {
  const text = String(value);
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** CSV for Spanish-locale Excel: `;` separator, UTF-8 BOM, CRLF line endings. */
export function shortageDocToCsv(doc: ShortageDoc): string {
  const rows = [
    CSV_HEADER,
    ...doc.items.map((i) => [
      i.code,
      i.name,
      i.activeIngredient,
      i.presentation,
      i.laboratory,
      i.category,
      i.stock,
      i.minStock,
      i.quantity,
    ]),
  ];
  return "\uFEFF" + rows.map((row) => row.map(csvField).join(";") + "\r\n").join("");
}
