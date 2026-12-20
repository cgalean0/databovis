import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { exitRecria, registerWeighing, listWeighings } from "./recriaApi.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function stub(status: number, payload: unknown) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;
  return calls;
}

describe("recriaApi", () => {
  it("posts a weighing to the recría route", async () => {
    const calls = stub(201, { id: "w1" });
    await registerWeighing("abc", { weighedOn: "2026-12-20", weightKg: 95, performedBy: "a@b.com" });
    assert.equal(calls[0].url, "/api/v1/recria/calves/abc/weighings");
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), {
      weighedOn: "2026-12-20",
      weightKg: 95,
      performedBy: "a@b.com",
    });
  });

  it("surfaces the server message verbatim on errors", async () => {
    stub(403, { message: "Solo el personal de Recría puede registrar pesajes.", status: 403 });
    await assert.rejects(
      () => registerWeighing("abc", { weighedOn: "2026-12-20", weightKg: 95, performedBy: "x@y.com" }),
      (error: Error) => error.message === "Solo el personal de Recría puede registrar pesajes.",
    );
  });

  it("sends destination and performer on exit", async () => {
    const calls = stub(200, {});
    await exitRecria("abc", "FEEDLOT", "vet@campo.com");
    assert.equal(calls[0].url, "/api/v1/recria/calves/abc/exit");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), {
      destination: "FEEDLOT",
      performedBy: "vet@campo.com",
    });
  });

  it("lists weighings with GET", async () => {
    const calls = stub(200, []);
    await listWeighings("abc");
    assert.equal(calls[0].url, "/api/v1/recria/calves/abc/weighings");
    assert.equal(calls[0].init?.method, undefined);
  });
});
