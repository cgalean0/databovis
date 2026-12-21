import { test } from "node:test";
import assert from "node:assert/strict";
import { homeViewFor, staffLabel, vetAreasOf, AREA_LABELS } from "./rules.ts";
import { loadStaff } from "../adapters/staffDirectory.ts";
import { SEED_STAFF } from "../data/seed.ts";
import type { StaffUser } from "./types.ts";

const user = (rol: StaffUser["rol"], areas: StaffUser["areas"]): StaffUser => ({
  email: "x@campo.com",
  nombre: "X",
  rol,
  areas,
});

test("each user opens the module of their area (R-04)", () => {
  assert.equal(homeViewFor(user("PARTERO", ["PREPARTO"])), "partero-dashboard");
  assert.equal(homeViewFor(user("VETERINARIO", ["PREPARTO", "GUACHERA"])), "vet-dashboard");
  assert.equal(homeViewFor(user("OPERARIO_RECRIA", ["RECRIA"])), "recria-operario");
  assert.equal(homeViewFor(user("VETERINARIO", ["RECRIA"])), "vet-dashboard");
  assert.equal(homeViewFor(user("ADMIN", ["ADMINISTRACION"])), "admin-dashboard");
  assert.equal(homeViewFor(user("ENCARGADO_FARMACIA", ["FARMACIA"])), "farmacia-dashboard");
});

test("the guachera peón opens their own alert screen; areas without a module open the pending-area view", () => {
  assert.equal(homeViewFor(user("PEON_GUACHERA", ["GUACHERA"])), "guachera-peon");
  assert.equal(homeViewFor(user("VETERINARIO", ["FARMACIA"])), "area-pendiente");
});

test("a vet sees every assigned area with a vet panel, recría included (AC-02)", () => {
  assert.deepEqual(vetAreasOf(user("VETERINARIO", ["RECRIA", "GUACHERA"])), ["GUACHERA", "RECRIA"]);
  assert.deepEqual(vetAreasOf(user("VETERINARIO", ["RECRIA"])), ["RECRIA"]);
  assert.deepEqual(
    vetAreasOf(user("VETERINARIO", ["RECRIA", "PREPARTO", "GUACHERA"])),
    ["PREPARTO", "GUACHERA", "RECRIA"],
  );
});

test("the switcher label names the role and the areas", () => {
  assert.equal(
    staffLabel(user("VETERINARIO", ["PREPARTO", "GUACHERA"])),
    "X — Veterinario · Preparto, Guachera"
  );
  assert.equal(AREA_LABELS.RECRIA, "Recría");
});

test("the directory comes from GET /api/v1/users", async () => {
  const remote: StaffUser[] = [user("PARTERO", ["PREPARTO"])];
  const calls: string[] = [];
  const fetcher = async (url: string) => {
    calls.push(url);
    return new Response(
      JSON.stringify([{ email: "x@campo.com", name: "X", role: "PARTERO", areas: ["PREPARTO"] }]),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };
  const result = await loadStaff(fetcher);
  assert.deepEqual(calls, ["/api/v1/users"]);
  assert.deepEqual(result, { users: remote, source: "server" });
});

test("without the server the directory falls back to the local seed", async () => {
  const offline = async () => {
    throw new TypeError("Failed to fetch");
  };
  const result = await loadStaff(offline);
  assert.equal(result.source, "seed");
  assert.deepEqual(result.users, SEED_STAFF);
  const failing = async () => new Response("boom", { status: 500 });
  assert.equal((await loadStaff(failing)).source, "seed");
});

test("the local seed mirrors the server seed: seven users, two vets", () => {
  assert.equal(SEED_STAFF.length, 7);
  const vets = SEED_STAFF.filter((u) => u.rol === "VETERINARIO");
  assert.deepEqual(
    vets.map((v) => v.areas),
    [["PREPARTO", "GUACHERA"], ["RECRIA"]]
  );
});

test("a vet panel offers only the assigned areas that have a vet panel (R-04)", () => {
  assert.deepEqual(vetAreasOf(user("VETERINARIO", ["PREPARTO", "GUACHERA"])), ["PREPARTO", "GUACHERA"]);
  assert.deepEqual(vetAreasOf(user("VETERINARIO", ["GUACHERA", "PREPARTO"])), ["PREPARTO", "GUACHERA"]);
  assert.deepEqual(vetAreasOf(user("VETERINARIO", ["GUACHERA"])), ["GUACHERA"]);
  assert.deepEqual(vetAreasOf(user("VETERINARIO", ["GUACHERA", "RECRIA"])), ["GUACHERA", "RECRIA"]);
  assert.deepEqual(vetAreasOf(user("VETERINARIO", ["FARMACIA"])), []);
});
