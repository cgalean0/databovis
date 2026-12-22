import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatAmount, formatMonth } from "./presenters.ts";

describe("textos", () => {
  it("formatea importes y meses", () => {
    assert.equal(formatAmount(null), "Incompleto");
    assert.equal(formatAmount(1234.5), "$ 1.234,50");
    assert.equal(formatMonth("2026-12"), "dic 2026");
  });
});
