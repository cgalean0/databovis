import { test } from "node:test";
import assert from "node:assert/strict";
import { orderAreasFor } from "./rules.ts";

// Spec 020 R-10 / S7: each productive area orders on its own; Tambo 1,
// Tambo 2 and Feedlot have no module, so any area panel can still order for them.
test("an area panel orders for its own area plus the destinations without module", () => {
  assert.deepEqual(orderAreasFor("RECRIA"), ["RECRIA", "TAMBO_1", "TAMBO_2", "FEEDLOT"]);
  assert.deepEqual(orderAreasFor("GUACHERA"), ["GUACHERA", "TAMBO_1", "TAMBO_2", "FEEDLOT"]);
  assert.deepEqual(orderAreasFor("PREPARTO"), ["PREPARTO", "TAMBO_1", "TAMBO_2", "FEEDLOT"]);
});

test("a destination without module is not listed twice", () => {
  assert.deepEqual(orderAreasFor("FEEDLOT"), ["FEEDLOT", "TAMBO_1", "TAMBO_2"]);
});
