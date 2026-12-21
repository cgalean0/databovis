import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { vetMenus } from "./vetMenus.ts";

describe("vetMenus (feature 026 S11)", () => {
  it("mobile and tablet keep only the bottom menu, no burger", () => {
    assert.deepEqual(vetMenus("mobile"), { burger: false, bottomNav: true, sidebar: false });
    assert.deepEqual(vetMenus("tablet"), { burger: false, bottomNav: true, sidebar: false });
  });

  it("desktop keeps the sidebar only", () => {
    assert.deepEqual(vetMenus("desktop"), { burger: false, bottomNav: false, sidebar: true });
  });
});
