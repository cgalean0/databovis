import {
  createOrder,
  createProduct,
  emptyPharmacyState,
  markPickedUp,
  markReady,
  registerAreaConsumption,
  registerIntake,
  startPreparation,
  type CommandContext,
} from "../domain/rules.ts";
import type { Actor, PharmacyState, ProductInput } from "../domain/types.ts";

// Demo data built through the domain rules, so the seed is always a state
// the rules themselves could have produced. Actors mirror the mock users in
// src/data/seed.ts.

export const SEED_PHARMACIST: Actor = {
  id: "farmacia@campo.com",
  name: "Laura Benítez",
  role: "ENCARGADO_FARMACIA",
  areas: ["FARMACIA"],
};
export const SEED_VET: Actor = {
  id: "veterinario@campo.com",
  name: "Dr. Marcos Villalba",
  role: "VETERINARIO",
  areas: ["PREPARTO", "GUACHERA"],
};

type SeedProduct = ProductInput & { initialStock: number };

const PRODUCTS: SeedProduct[] = [
  { name: "Florfenicol 30%", activeIngredient: "Florfenicol", presentationType: "FRASCO", presentationContent: "100 ml", laboratory: "Biogénesis Bagó", category: "ANTIBIOTICO", minStock: 6, initialStock: 14 },
  { name: "Oxitetraciclina LA", activeIngredient: "Oxitetraciclina", presentationType: "FRASCO", presentationContent: "250 ml", laboratory: "Zoetis", category: "ANTIBIOTICO", minStock: 4, initialStock: 2 },
  { name: "Flunixin meglumina", activeIngredient: "Flunixin meglumina", presentationType: "FRASCO", presentationContent: "100 ml", laboratory: "MSD Salud Animal", category: "ANTIINFLAMATORIO", minStock: 4, initialStock: 9 },
  { name: "Meloxicam 2%", activeIngredient: "Meloxicam", presentationType: "FRASCO", presentationContent: "50 ml", laboratory: "Boehringer Ingelheim", category: "ANTIINFLAMATORIO", minStock: 3, initialStock: 3 },
  { name: "Bromhexina", activeIngredient: "Bromhexina", presentationType: "FRASCO", presentationContent: "100 ml", laboratory: "König", category: "OTROS", minStock: 3, initialStock: 5 },
  { name: "Ivermectina 1%", activeIngredient: "Ivermectina", presentationType: "FRASCO", presentationContent: "500 ml", laboratory: "Biogénesis Bagó", category: "ANTIPARASITARIO", minStock: 2, initialStock: 0 },
  { name: "Toltrazuril 5%", activeIngredient: "Toltrazuril", presentationType: "FRASCO", presentationContent: "250 ml", laboratory: "Elanco", category: "ANTIPARASITARIO", minStock: 2, initialStock: 4 },
  { name: "Vacuna clostridial polivalente", activeIngredient: "Clostridios inactivados", presentationType: "FRASCO", presentationContent: "50 dosis", laboratory: "Biogénesis Bagó", category: "VACUNA", minStock: 3, initialStock: 6 },
  { name: "Vitamina ADE", activeIngredient: "Vitaminas A, D3 y E", presentationType: "FRASCO", presentationContent: "100 ml", laboratory: "König", category: "VITAMINAS_MINERALES", minStock: 3, initialStock: 1 },
  { name: "Sales de rehidratación oral", activeIngredient: "Electrolitos", presentationType: "BOLSA", presentationContent: "1 kg", laboratory: "Vetanco", category: "OTROS", minStock: 5, initialStock: 12 },
  { name: "Oxitocina", activeIngredient: "Oxitocina", presentationType: "AMPOLLA", presentationContent: "10 ml", laboratory: "Zoetis", category: "HORMONAL", minStock: 10, initialStock: 18 },
  { name: "Jeringas descartables 10 ml", activeIngredient: "—", presentationType: "CAJA", presentationContent: "100 u", laboratory: "Rymco", category: "OTROS", minStock: 2, initialStock: 3 },
];

export function seedPharmacyState(): PharmacyState {
  let seq = 0;
  const at = (iso: string): CommandContext => ({ now: iso, newId: () => `seed-${++seq}` });

  let state = emptyPharmacyState();
  for (const product of PRODUCTS) {
    state = createProduct(state, product, SEED_PHARMACIST, at("2026-12-01T09:00:00.000Z")).state;
  }
  const byName = (name: string) => {
    const product = state.products.find((p) => p.name === name);
    if (!product) throw new Error(`Seed product not found: ${name}`);
    return product.id;
  };

  state = registerIntake(
    state,
    {
      supplier: "Droguería Veterinaria del Sur",
      documentNumber: "R-0003-00045121",
      receivedAt: "2026-12-10",
      items: [
        { productId: byName("Florfenicol 30%"), quantity: 6 },
        { productId: byName("Flunixin meglumina"), quantity: 4 },
      ],
    },
    SEED_PHARMACIST,
    at("2026-12-10T11:30:00.000Z"),
  ).state;

  const delivered = createOrder(
    state,
    {
      area: "GUACHERA",
      items: [
        { productId: byName("Florfenicol 30%"), quantity: 2 },
        { productId: byName("Bromhexina"), quantity: 1 },
      ],
      notes: "Tratamiento neumonía jaulas 12 a 15",
    },
    SEED_VET,
    at("2026-12-18T08:15:00.000Z"),
  );
  state = delivered.state;
  state = startPreparation(state, delivered.value.id, SEED_PHARMACIST, at("2026-12-18T08:40:00.000Z")).state;
  state = markReady(
    state,
    delivered.value.id,
    delivered.value.items.map((i) => ({ productId: i.productId, quantity: i.requestedQty })),
    SEED_PHARMACIST,
    at("2026-12-18T09:05:00.000Z"),
  ).state;

  state = createOrder(
    state,
    {
      area: "GUACHERA",
      items: [
        { productId: byName("Oxitocina"), quantity: 4 },
        { productId: byName("Meloxicam 2%"), quantity: 1 },
      ],
    },
    SEED_VET,
    at("2026-12-19T16:20:00.000Z"),
  ).state;

  // Already picked up, so Preparto starts with stock of its own.
  const pickedUp = createOrder(
    state,
    {
      area: "PREPARTO",
      items: [
        { productId: byName("Oxitocina"), quantity: 3 },
        { productId: byName("Flunixin meglumina"), quantity: 2 },
      ],
    },
    SEED_VET,
    at("2026-12-20T07:30:00.000Z"),
  );
  state = pickedUp.state;
  state = startPreparation(state, pickedUp.value.id, SEED_PHARMACIST, at("2026-12-20T07:45:00.000Z")).state;
  state = markReady(
    state,
    pickedUp.value.id,
    pickedUp.value.items.map((i) => ({ productId: i.productId, quantity: i.requestedQty })),
    SEED_PHARMACIST,
    at("2026-12-20T08:00:00.000Z"),
  ).state;
  state = markPickedUp(state, pickedUp.value.id, SEED_PHARMACIST, at("2026-12-20T08:30:00.000Z")).state;
  state = registerAreaConsumption(
    state,
    { area: "PREPARTO", productId: byName("Oxitocina"), quantity: 1, note: "Vaca 2381, retención de placenta" },
    SEED_VET,
    at("2026-12-20T09:10:00.000Z"),
  ).state;

  return state;
}
