import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  admitToRecria,
  changePenDiet,
  createDiet,
  exitRecria,
  listDietChanges,
  listDiets,
  listPenMoves,
  listPens,
  listReadings,
  listWeighings,
  moveCalfToPen,
  registerReading,
  registerWeighing,
} from "./recriaApi.ts";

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

describe("recriaApi pens (021)", () => {
  const base = "/api/v1/recria";
  const body = (c: { init?: RequestInit }) => JSON.parse(String(c.init?.body));

  it("still admits a calf, now sending penId (AC-02)", async () => {
    const calls = stub(200, {});
    await admitToRecria("abc", "pen-3", "vet@campo.com");
    assert.equal(calls[0].url, `${base}/calves/abc/admission`);
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(body(calls[0]), { penId: "pen-3", performedBy: "vet@campo.com" });
  });

  it("lists pens and diets with GET", async () => {
    const calls = stub(200, []);
    await listPens();
    await listDiets();
    assert.deepEqual(calls.map((c) => c.url), [`${base}/pens`, `${base}/diets`]);
    assert.equal(calls[0].init?.method, undefined);
  });

  it("creates a diet", async () => {
    const calls = stub(201, { id: "d1" });
    await createDiet({ name: "Recría inicial", kgPerAnimalPerDay: 4, performedBy: "v@c.com" });
    assert.equal(calls[0].url, `${base}/diets`);
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(body(calls[0]), { name: "Recría inicial", kgPerAnimalPerDay: 4, performedBy: "v@c.com" });
  });

  it("changes a pen diet with PUT (AC-06)", async () => {
    const calls = stub(200, {});
    await changePenDiet("p1", {
      dietId: "d1",
      kgPerAnimalPerDay: 4.5,
      reason: "comederos vacíos",
      performedBy: "v@c.com",
    });
    assert.equal(calls[0].url, `${base}/pens/p1/diet`);
    assert.equal(calls[0].init?.method, "PUT");
    assert.deepEqual(body(calls[0]), {
      dietId: "d1",
      kgPerAnimalPerDay: 4.5,
      reason: "comederos vacíos",
      performedBy: "v@c.com",
    });
  });

  it("reads diet changes and readings of a pen", async () => {
    const calls = stub(200, []);
    await listDietChanges("p1");
    await listReadings("p1");
    assert.deepEqual(calls.map((c) => c.url), [`${base}/pens/p1/diet-changes`, `${base}/pens/p1/readings`]);
  });

  it("registers a reading (AC-05)", async () => {
    const calls = stub(201, {});
    await registerReading("p1", { score: 1, note: "vacío", performedBy: "o@c.com" });
    assert.equal(calls[0].url, `${base}/pens/p1/readings`);
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(body(calls[0]), { score: 1, note: "vacío", performedBy: "o@c.com" });
  });

  it("moves a calf and lists its pen moves (AC-03)", async () => {
    const calls = stub(200, []);
    await moveCalfToPen("abc", "p5", "v@c.com");
    await listPenMoves("abc");
    assert.equal(calls[0].url, `${base}/calves/abc/pen`);
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(body(calls[0]), { penId: "p5", performedBy: "v@c.com" });
    assert.equal(calls[1].url, `${base}/calves/abc/pen-moves`);
  });
});
