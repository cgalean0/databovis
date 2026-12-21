import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  closeAlert,
  countOpenAlerts,
  createAlert,
  describeError,
  listAlertCalves,
  listAlerts,
  listMyAlerts,
  markSeen,
} from "./alertsApi.ts";
import { ApiRequestError } from "../../../api/calves.ts";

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

describe("alertsApi", () => {
  it("creates an alert with the contract body", async () => {
    const calls = stub(201, { id: "a1" });
    await createAlert({ calfId: "c1", symptoms: ["NO_COME", "DIARREA"], note: "x", performedBy: "p@c.com" });
    assert.equal(calls[0].url, "/api/v1/alerts");
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), {
      calfId: "c1",
      symptoms: ["NO_COME", "DIARREA"],
      note: "x",
      performedBy: "p@c.com",
    });
  });

  it("omits an empty note", async () => {
    const calls = stub(201, {});
    await createAlert({ calfId: "c1", symptoms: ["NO_COME"], note: "  ", performedBy: "p@c.com" });
    assert.equal("note" in JSON.parse(String(calls[0].init?.body)), false);
  });

  it("lists the open alerts of an area, newest first from the server", async () => {
    const calls = stub(200, []);
    await listAlerts("RECRIA", { open: true });
    assert.equal(calls[0].url, "/api/v1/alerts?area=RECRIA&open=true");
  });

  it("lists a person's own alerts with an encoded email", async () => {
    const calls = stub(200, []);
    await listMyAlerts("pedro+x@campo.com");
    assert.equal(calls[0].url, "/api/v1/alerts?reportedBy=pedro%2Bx%40campo.com");
  });

  it("reads the open counter", async () => {
    const calls = stub(200, { open: 3 });
    assert.equal(await countOpenAlerts("GUACHERA"), 3);
    assert.equal(calls[0].url, "/api/v1/alerts/count?area=GUACHERA");
  });

  it("marks seen and closes through the id routes", async () => {
    const calls = stub(200, {});
    await markSeen("a/1", "v@c.com");
    await closeAlert("a1", "tratado con Florfenicol", "v@c.com");
    assert.equal(calls[0].url, "/api/v1/alerts/a%2F1/seen");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), { performedBy: "v@c.com" });
    assert.equal(calls[1].url, "/api/v1/alerts/a1/close");
    assert.deepEqual(JSON.parse(String(calls[1].init?.body)), {
      note: "tratado con Florfenicol",
      performedBy: "v@c.com",
    });
  });

  it("reads the calf pickers of each area", async () => {
    const calls = stub(200, [
      { id: "c1", senasaId: "0000000001", caravana: "CAR-1", sex: "M", status: "EN_GUACHERA" },
    ]);
    const guachera = await listAlertCalves("GUACHERA");
    await listAlertCalves("RECRIA");
    assert.equal(calls[0].url, "/api/v1/guachera/calves");
    assert.equal(calls[1].url, "/api/v1/recria/calves");
    // Sex is kept: the peón confirms it when typing the calf number (spec 023 S7).
    assert.deepEqual(guachera, [{ id: "c1", senasaId: "0000000001", caravana: "CAR-1", sex: "M" }]);
  });

  it("surfaces the server message verbatim and falls back for connection errors", async () => {
    stub(409, { message: "Este ternero ya tiene una alerta abierta.", status: 409 });
    await assert.rejects(
      createAlert({ calfId: "c1", symptoms: ["NO_COME"], performedBy: "p@c.com" }),
      (e: unknown) => {
        assert.ok(e instanceof ApiRequestError);
        assert.equal(describeError(e), "Este ternero ya tiene una alerta abierta.");
        return true;
      },
    );
    assert.equal(describeError(new TypeError("x")), "No se pudo conectar con el servidor.");
  });
});
