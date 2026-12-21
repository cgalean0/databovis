import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  balanceToCsv,
  closeBalance,
  countsToSave,
  discardBalance,
  openBalance,
  openBalanceOf,
  saveBalanceCounts,
} from "./balances.ts";
import {
  adjustStock,
  createOrder,
  createProduct,
  emptyPharmacyState,
  markReady,
  registerIntake,
  setProductActive,
  startPreparation,
  type CommandContext,
} from "./rules.ts";
import type { Actor, PharmacyState, ProductInput } from "./types.ts";

const PHARMACIST: Actor = { id: "U-FARM", name: "Laura Farmacia", role: "ENCARGADO_FARMACIA", areas: ["FARMACIA"] };
const VET: Actor = { id: "U-VET", name: "Dr. Vet", role: "VETERINARIO", areas: ["GUACHERA", "PREPARTO", "RECRIA", "TAMBO_1", "TAMBO_2", "FEEDLOT"] };

function ctx(now = "2026-12-31T18:00:00.000Z"): CommandContext {
  let seq = 0;
  return { now, newId: () => `${now}-${++seq}` };
}

const INPUT: ProductInput = {
  name: "Florfenicol 30%",
  activeIngredient: "Florfenicol",
  presentationType: "FRASCO",
  presentationContent: "100 ml",
  laboratory: "Biogénesis Bagó",
  category: "ANTIBIOTICO",
  minStock: 2,
};

/** Florfenicol: initial 10, intake +5, order -3, adjustment -1 → 11. Flunixin: initial 4. Inactive product ignored. */
function setup() {
  const c = ctx("2026-12-01T10:00:00.000Z");
  let state: PharmacyState = emptyPharmacyState();
  const flor = createProduct(state, { ...INPUT, initialStock: 10 }, PHARMACIST, c);
  const flun = createProduct(flor.state, { ...INPUT, name: "Flunixin", initialStock: 4 }, PHARMACIST, c);
  const old = createProduct(flun.state, { ...INPUT, name: "Discontinuado" }, PHARMACIST, c);
  state = setProductActive(old.state, old.value.id, false, PHARMACIST, c).state;
  state = registerIntake(
    state,
    { supplier: "Droguería", documentNumber: "R-1", receivedAt: "2026-12-02", items: [{ productId: flor.value.id, quantity: 5 }] },
    PHARMACIST,
    c,
  ).state;
  const order = createOrder(state, { area: "FEEDLOT", items: [{ productId: flor.value.id, quantity: 3 }] }, VET, c);
  state = startPreparation(order.state, order.value.id, PHARMACIST, c).state;
  state = markReady(state, order.value.id, [{ productId: flor.value.id, quantity: 3 }], PHARMACIST, c).state;
  state = adjustStock(state, { productId: flor.value.id, newStock: 11, reason: "Frasco roto" }, PHARMACIST, c).state;
  return { state, flor: flor.value, flun: flun.value };
}

describe("balance", () => {
  it("opens with a sheet of every active product, uncounted", () => {
    const { state } = setup();
    const { state: next, value } = openBalance(state, PHARMACIST, ctx());
    assert.equal(value.number, "BAL-0001");
    assert.equal(value.status, "ABIERTO");
    assert.deepEqual(
      value.lines.map((l) => [l.name, l.counted]),
      [
        ["Florfenicol 30%", null],
        ["Flunixin", null],
      ],
    );
    assert.equal(openBalanceOf(next)?.id, value.id);
    assert.equal(value.periodFrom, null);
    // Opening a balance never touches stock.
    assert.deepEqual(next.products, state.products);
  });

  it("only lets the pharmacist manage balances, one open at a time", () => {
    const { state } = setup();
    assert.throws(() => openBalance(state, VET, ctx()), { message: "Solo el encargado de farmacia puede realizar esta acción." });
    const opened = openBalance(state, PHARMACIST, ctx()).state;
    assert.throws(() => openBalance(opened, PHARMACIST, ctx()), {
      message: "Ya hay un balance abierto (BAL-0001). Cerralo o descartalo antes de iniciar otro.",
    });
  });

  it("two tabs on one balance keep both counts (finding 019-01)", () => {
    const { state, flor, flun } = setup();
    const { state: opened, value: balance } = openBalance(state, PHARMACIST, ctx());
    // Both tabs opened the sheet with every line empty.
    const baseline = { [flor.id]: null, [flun.id]: null };
    // Tab A saves 7 for the first product.
    const afterA = saveBalanceCounts(
      opened, balance.id, countsToSave(balance.lines, { [flor.id]: "7", [flun.id]: "" }, baseline), PHARMACIST, ctx(),
    ).state;
    // Tab B changes only the second product: its stale empty first line must not travel.
    const fromB = countsToSave(balance.lines, { [flor.id]: "", [flun.id]: "3" }, baseline);
    assert.deepEqual(fromB, [{ productId: flun.id, counted: 3, previous: null }]);
    const afterB = saveBalanceCounts(afterA, balance.id, fromB, PHARMACIST, ctx()).state;
    assert.deepEqual(openBalanceOf(afterB)!.lines.map((l) => l.counted), [7, 3]);
  });

  it("reports the conflict instead of overwriting a count another tab saved (finding 019-01)", () => {
    const { state, flor } = setup();
    const { state: opened, value: balance } = openBalance(state, PHARMACIST, ctx());
    const afterA = saveBalanceCounts(opened, balance.id, [{ productId: flor.id, counted: 7, previous: null }], PHARMACIST, ctx()).state;
    assert.throws(
      () => saveBalanceCounts(afterA, balance.id, [{ productId: flor.id, counted: 5, previous: null }], PHARMACIST, ctx()),
      {
        message: "Otra pestaña guardó 7 para Florfenicol 30% mientras contabas. Revisá el conteo y, si querés dejar el tuyo, guardá de nuevo.",
      },
    );
    assert.deepEqual(openBalanceOf(afterA)!.lines.map((l) => l.counted)[0], 7);
  });

  it("saves partial counts and validates them", () => {
    const { state, flor, flun } = setup();
    const { state: opened, value: balance } = openBalance(state, PHARMACIST, ctx());
    const saved = saveBalanceCounts(opened, balance.id, [{ productId: flor.id, counted: 9 }], PHARMACIST, ctx()).state;
    assert.deepEqual(
      openBalanceOf(saved)!.lines.map((l) => l.counted),
      [9, null],
    );
    assert.throws(
      () => saveBalanceCounts(saved, balance.id, [{ productId: flun.id, counted: -1 }], PHARMACIST, ctx()),
      { message: "El conteo debe ser un número entero mayor o igual a 0.", field: `count.${flun.id}` },
    );
  });

  it("refuses to close while products are uncounted", () => {
    const { state, flor } = setup();
    const { state: opened, value: balance } = openBalance(state, PHARMACIST, ctx());
    const saved = saveBalanceCounts(opened, balance.id, [{ productId: flor.id, counted: 9 }], PHARMACIST, ctx()).state;
    assert.throws(() => closeBalance(saved, balance.id, PHARMACIST, ctx()), {
      message: "Falta contar 1 producto: Flunixin.",
      field: "counts",
    });
  });

  it("closes: stock becomes the count, differences become adjustments, summary is stored", () => {
    const { state, flor, flun } = setup();
    const { state: opened, value: balance } = openBalance(state, PHARMACIST, ctx());
    const counted = saveBalanceCounts(
      opened,
      balance.id,
      [
        { productId: flor.id, counted: 9 },
        { productId: flun.id, counted: 4 },
      ],
      PHARMACIST,
      ctx(),
    ).state;
    const before = counted.movements.length;
    const { state: closed, value } = closeBalance(counted, balance.id, PHARMACIST, ctx());

    assert.equal(value.status, "CERRADO");
    assert.equal(value.closedAt, "2026-12-31T18:00:00.000Z");
    assert.deepEqual(value.closedBy, PHARMACIST);
    assert.equal(closed.products.find((p) => p.id === flor.id)!.stock, 9);
    assert.equal(closed.products.find((p) => p.id === flun.id)!.stock, 4);

    // Only Florfenicol differs (11 → 9).
    const adjustments = closed.movements.slice(before);
    assert.equal(adjustments.length, 1);
    assert.equal(adjustments[0].type, "AJUSTE");
    assert.equal(adjustments[0].quantity, -2);
    assert.equal(adjustments[0].reason, "Balance BAL-0001");
    assert.deepEqual(adjustments[0].reference, { kind: "BALANCE", id: balance.id, label: "BAL-0001" });

    const [florLine, flunLine] = value.lines;
    assert.deepEqual(florLine.summary, {
      opening: 10, // the product's initial stock counts as opening, not as an adjustment
      intakes: 5,
      orders: 3,
      adjustments: -1, // broken bottle
      system: 11,
      counted: 9,
      difference: -2,
    });
    assert.deepEqual(flunLine.summary, { opening: 4, intakes: 0, orders: 0, adjustments: 0, system: 4, counted: 4, difference: 0 });
    assert.equal(openBalanceOf(closed), undefined);
  });

  it("next balance's period starts at the previous close and excludes its adjustments", () => {
    const { state, flor, flun } = setup();
    const first = openBalance(state, PHARMACIST, ctx());
    let next = saveBalanceCounts(
      first.state,
      first.value.id,
      [
        { productId: flor.id, counted: 9 },
        { productId: flun.id, counted: 4 },
      ],
      PHARMACIST,
      ctx(),
    ).state;
    next = closeBalance(next, first.value.id, PHARMACIST, ctx()).state;

    const later = ctx("2027-01-31T18:00:00.000Z");
    next = registerIntake(
      next,
      { supplier: "Droguería", documentNumber: "R-2", receivedAt: "2027-01-10", items: [{ productId: flun.id, quantity: 6 }] },
      PHARMACIST,
      later,
    ).state;
    const second = openBalance(next, PHARMACIST, later);
    assert.equal(second.value.number, "BAL-0002");
    assert.equal(second.value.periodFrom, "2026-12-31T18:00:00.000Z");
    next = saveBalanceCounts(
      second.state,
      second.value.id,
      [
        { productId: flor.id, counted: 9 },
        { productId: flun.id, counted: 10 },
      ],
      PHARMACIST,
      later,
    ).state;
    const { value } = closeBalance(next, second.value.id, PHARMACIST, later);
    assert.deepEqual(value.lines[0].summary, { opening: 9, intakes: 0, orders: 0, adjustments: 0, system: 9, counted: 9, difference: 0 });
    assert.deepEqual(value.lines[1].summary, { opening: 4, intakes: 6, orders: 0, adjustments: 0, system: 10, counted: 10, difference: 0 });
  });

  it("can be discarded without touching stock", () => {
    const { state, flor } = setup();
    const { state: opened, value: balance } = openBalance(state, PHARMACIST, ctx());
    const saved = saveBalanceCounts(opened, balance.id, [{ productId: flor.id, counted: 0 }], PHARMACIST, ctx()).state;
    const { state: discarded, value } = discardBalance(saved, balance.id, PHARMACIST, ctx());
    assert.equal(value.status, "DESCARTADO");
    assert.deepEqual(discarded.products, state.products);
    assert.deepEqual(discarded.movements, state.movements);
    assert.equal(openBalanceOf(discarded), undefined);
    // A closed or discarded balance cannot be edited.
    assert.throws(() => saveBalanceCounts(discarded, balance.id, [], PHARMACIST, ctx()), {
      message: "El balance BAL-0001 ya no está abierto.",
    });
  });

  it("exports the closed summary as Spanish-Excel CSV", () => {
    const { state, flor, flun } = setup();
    const opened = openBalance(state, PHARMACIST, ctx());
    const counted = saveBalanceCounts(
      opened.state,
      opened.value.id,
      [
        { productId: flor.id, counted: 9 },
        { productId: flun.id, counted: 4 },
      ],
      PHARMACIST,
      ctx(),
    ).state;
    const { value } = closeBalance(counted, opened.value.id, PHARMACIST, ctx());
    const csv = balanceToCsv(value);
    assert.ok(csv.startsWith("\uFEFFCódigo;Producto;Presentación;Stock inicial;Ingresos;Egresos;Ajustes;Stock sistema;Contado;Diferencia\r\n"));
    assert.ok(csv.includes("MED-0001;Florfenicol 30%;Frasco 100 ml;10;5;3;-1;11;9;-2\r\n"));
    assert.ok(csv.endsWith("MED-0002;Flunixin;Frasco 100 ml;4;0;0;0;4;4;0\r\n"));
  });
});
