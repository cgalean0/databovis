import { test } from "node:test";
import assert from "node:assert/strict";
import { createOrder, createProduct, emptyPharmacyState, type CommandContext } from "./rules.ts";
import type { Actor } from "./types.ts";

// Spec 021 S5: "si un veterinario no está encargado de esa area directamente no
// pueda realizar el pedido".

const PHARMACIST: Actor = { id: "farmacia@campo.com", name: "Laura", role: "ENCARGADO_FARMACIA", areas: ["FARMACIA"] };
const VILLALBA: Actor = { id: "veterinario@campo.com", name: "Villalba", role: "VETERINARIO", areas: ["PREPARTO", "GUACHERA"] };

function ctx(): CommandContext {
  let n = 0;
  return { now: () => "2026-12-20T10:00:00.000Z", newId: () => `ID-${++n}` };
}

function withProduct() {
  const c = ctx();
  const { state, value } = createProduct(
    emptyPharmacyState(),
    { name: "Florfenicol 30%", activeIngredient: "Florfenicol", presentationType: "FRASCO", presentationContent: "100 ml", laboratory: "Lab", category: "ANTIBIOTICO", minStock: 1, initialStock: 10 },
    PHARMACIST,
    c,
  );
  return { state, product: value, c };
}

test("a vet orders for an area in charge", () => {
  const { state, product, c } = withProduct();
  const { value } = createOrder(state, { area: "GUACHERA", items: [{ productId: product.id, quantity: 1 }] }, VILLALBA, c);
  assert.equal(value.area, "GUACHERA");
});

test("a vet cannot order for an area not in charge, nor for destinations without vet", () => {
  const { state, product, c } = withProduct();
  for (const area of ["RECRIA", "FEEDLOT", "TAMBO_1", "TAMBO_2"] as const) {
    assert.throws(
      () => createOrder(state, { area, items: [{ productId: product.id, quantity: 1 }] }, VILLALBA, c),
      { message: "Solo podés pedir medicamentos para las áreas que tenés a cargo.", name: "PharmacyError" },
    );
  }
});
