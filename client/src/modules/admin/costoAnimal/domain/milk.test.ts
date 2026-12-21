import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { milkLitersPerDay } from "./milk.ts";

describe("litros de leche por día (D-02)", () => {
  it("las hembras siguen la tabla por semana de Guachera", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((w) => milkLitersPerDay("H", w)), [4, 4, 6, 8, 8, 6, 4, 4]);
  });

  it("los machos toman la parte de un grupo de 12", () => {
    assert.equal(milkLitersPerDay("M", 1), 40 / 12);
    assert.equal(milkLitersPerDay("M", 9), 40 / 12);
  });

  it("pasada la tabla el ternero está deslechado y no suma leche", () => {
    assert.equal(milkLitersPerDay("H", 9), 0);
    assert.equal(milkLitersPerDay("M", 10), 0);
  });
});
