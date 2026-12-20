import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createProduct, emptyPharmacyState, setProductActive, type CommandContext } from "./rules.ts";
import { computeShortages, createShortageDoc, isLowStock, shortageDocToCsv } from "./shortages.ts";
import type { Actor, PharmacyState, ProductInput } from "./types.ts";

const PHARMACIST: Actor = { id: "U-FARM", name: "Laura Farmacia", role: "ENCARGADO_FARMACIA", areas: ["FARMACIA"] };
const VET: Actor = { id: "U-VET", name: "Dr. Vet", role: "VETERINARIO", areas: ["GUACHERA", "PREPARTO", "RECRIA", "TAMBO_1", "TAMBO_2", "FEEDLOT"] };

function ctx(): CommandContext {
  let seq = 0;
  return { now: "2026-12-20T10:00:00.000Z", newId: () => `id-${++seq}` };
}

const INPUT: ProductInput = {
  name: "Florfenicol 30%",
  activeIngredient: "Florfenicol",
  presentationType: "FRASCO",
  presentationContent: "100 ml",
  laboratory: "Biogénesis Bagó",
  category: "ANTIBIOTICO",
  minStock: 5,
};

function seeded(): { state: PharmacyState; c: CommandContext } {
  const c = ctx();
  let state = emptyPharmacyState();
  state = createProduct(state, { ...INPUT, initialStock: 2 }, PHARMACIST, c).state; // short by 3
  state = createProduct(state, { ...INPUT, name: "Flunixin", initialStock: 5 }, PHARMACIST, c).state; // at min
  state = createProduct(state, { ...INPUT, name: "Ivermectina", initialStock: 0 }, PHARMACIST, c).state; // short by 5
  return { state, c };
}

describe("shortages", () => {
  it("flags active products strictly below the minimum with the suggested quantity", () => {
    const { state } = seeded();
    const shortages = computeShortages(state.products);
    assert.deepEqual(
      shortages.map((s) => [s.product.name, s.suggestedQty]),
      [
        ["Florfenicol 30%", 3],
        ["Ivermectina", 5],
      ],
    );
    assert.equal(isLowStock(state.products[0]), true);
    assert.equal(isLowStock(state.products[1]), false);
  });

  it("ignores inactive products", () => {
    const { state, c } = seeded();
    const next = setProductActive(state, state.products[0].id, false, PHARMACIST, c).state;
    assert.deepEqual(
      computeShortages(next.products).map((s) => s.product.name),
      ["Ivermectina"],
    );
  });

  it("logs a numbered document with a product snapshot and edited quantities", () => {
    const { state, c } = seeded();
    const [first, , third] = state.products;
    const { state: next, value } = createShortageDoc(
      state,
      [
        { productId: first.id, quantity: 10 },
        { productId: third.id, quantity: 5 },
      ],
      PHARMACIST,
      c,
    );
    assert.equal(value.number, "FAL-0001");
    assert.deepEqual(value.actor, PHARMACIST);
    assert.equal(value.createdAt, "2026-12-20T10:00:00.000Z");
    assert.deepEqual(value.items[0], {
      productId: first.id,
      code: "MED-0001",
      name: "Florfenicol 30%",
      activeIngredient: "Florfenicol",
      presentation: "Frasco 100 ml",
      laboratory: "Biogénesis Bagó",
      category: "Antibiótico",
      stock: 2,
      minStock: 5,
      quantity: 10,
    });
    assert.equal(next.shortageDocs.length, 1);
    const again = createShortageDoc(next, [{ productId: first.id, quantity: 1 }], PHARMACIST, c);
    assert.equal(again.value.number, "FAL-0002");
  });

  it("validates the document items and the actor", () => {
    const { state, c } = seeded();
    const id = state.products[0].id;
    assert.throws(() => createShortageDoc(state, [], PHARMACIST, c), { message: "Agregá al menos un producto." });
    assert.throws(() => createShortageDoc(state, [{ productId: id, quantity: 0 }], PHARMACIST, c), {
      message: "Las cantidades deben ser números enteros mayores a 0.",
    });
    assert.throws(() => createShortageDoc(state, [{ productId: id, quantity: 1 }], VET, c), {
      message: "Solo el encargado de farmacia puede realizar esta acción.",
    });
  });

  it("exports the document as an Excel-friendly CSV", () => {
    const { state, c } = seeded();
    const tricky = createProduct(
      state,
      { ...INPUT, name: 'Vitamina "AD3E"; inyectable', laboratory: "Lab\nNorte" },
      PHARMACIST,
      c,
    );
    const { value } = createShortageDoc(
      tricky.state,
      [
        { productId: state.products[0].id, quantity: 3 },
        { productId: tricky.value.id, quantity: 2 },
      ],
      PHARMACIST,
      c,
    );
    const csv = shortageDocToCsv(value);
    assert.ok(csv.startsWith("\uFEFF"), "starts with a UTF-8 BOM");
    const lines = csv.slice(1).split("\r\n");
    assert.equal(
      lines[0],
      "Código;Producto;Principio activo;Presentación;Laboratorio;Categoría;Stock actual;Stock mínimo;Cantidad a pedir",
    );
    assert.equal(lines[1], "MED-0001;Florfenicol 30%;Florfenicol;Frasco 100 ml;Biogénesis Bagó;Antibiótico;2;5;3");
    assert.equal(
      csv.slice(1).split("\r\n").slice(2).join("\r\n"),
      'MED-0004;"Vitamina ""AD3E""; inyectable";Florfenicol;Frasco 100 ml;"Lab\nNorte";Antibiótico;0;5;2\r\n',
    );
  });
});
