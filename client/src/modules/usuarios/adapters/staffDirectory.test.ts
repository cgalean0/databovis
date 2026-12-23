import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleStaff } from "./staffDirectory.ts";
import { SEED_STAFF } from "../data/seed.ts";

test("without demo areas every user is shown", () => {
  assert.deepEqual(visibleStaff(SEED_STAFF, undefined), SEED_STAFF);
});

test("demo areas keep only the users who work entirely in them", () => {
  const emails = visibleStaff(SEED_STAFF, "PREPARTO, GUACHERA").map((u) => u.email);
  assert.deepEqual(emails, ["partero@campo.com", "guachera@campo.com", "veterinario@campo.com"]);
});

test("a wrong value shows everyone instead of an empty switcher", () => {
  assert.deepEqual(visibleStaff(SEED_STAFF, "OTRA"), SEED_STAFF);
});
