import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getPageTokens, paginate } from "./pagination.ts";

const items = Array.from({ length: 45 }, (_, index) => index + 1);

describe("paginate", () => {
  it("returns only the requested page, never the whole list", () => {
    const page = paginate(items, 1, 20);
    assert.deepEqual(page.items, items.slice(0, 20));
    assert.equal(page.totalPages, 3);
    assert.equal(page.firstItem, 1);
    assert.equal(page.lastItem, 20);
    assert.equal(page.total, 45);
  });

  it("returns the partial last page", () => {
    const page = paginate(items, 3, 20);
    assert.deepEqual(page.items, [41, 42, 43, 44, 45]);
    assert.equal(page.firstItem, 41);
    assert.equal(page.lastItem, 45);
  });

  it("clamps a page past the end (the list shrank) to the last page", () => {
    const page = paginate(items, 9, 20);
    assert.equal(page.page, 3);
    assert.deepEqual(page.items, [41, 42, 43, 44, 45]);
  });

  it("reports an empty list as page 1 of 1 with no items", () => {
    const page = paginate([], 2, 20);
    assert.equal(page.page, 1);
    assert.equal(page.totalPages, 1);
    assert.deepEqual(page.items, []);
    assert.equal(page.firstItem, 0);
    assert.equal(page.lastItem, 0);
  });
});

describe("getPageTokens", () => {
  it("lists every page when there are few", () => {
    assert.deepEqual(getPageTokens(2, 5), [1, 2, 3, 4, 5]);
  });

  it("collapses distant pages into ellipses", () => {
    assert.deepEqual(getPageTokens(10, 20), [1, "ellipsis", 9, 10, 11, "ellipsis", 20]);
  });
});
