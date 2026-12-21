import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ClinicalAnimalData, TratamientoRecord } from "../app/data/clinicalTypes.ts";
import type { TreatmentJson } from "../api/treatments.ts";
import {
  PROTOCOLOS_KEY,
  saveProtocolo,
  TreatmentStore,
  type LegacyImportStorage,
  type TreatmentsApi,
} from "./useClinicalLocalStore.ts";

function serverTreatment(id: string, calfId: string, area = "GUACHERA", overrides: Partial<TreatmentJson> = {}): TreatmentJson {
  return {
    id,
    calfId,
    area,
    pathology: null,
    reason: "Diarrea",
    priority: null,
    protocolId: null,
    startedAt: "2026-12-18T13:00:00Z",
    endedOn: null,
    result: null,
    notes: null,
    createdBy: "vet@x.com",
    legacyId: null,
    drugs: [{ id: `${id}-d`, drug: "Enro", dose: "5 ml", route: "IM", frequency: "c/12h", durationDays: 3, doses: [] }],
    ...overrides,
  };
}

function record(id: string, overrides: Partial<TratamientoRecord> = {}): TratamientoRecord {
  return {
    id,
    terneroId: "C-1",
    medicamento: "Enro",
    dosis: "5 ml",
    via: "IM",
    frecuencia: "c/12h",
    fechaInicio: "2026-12-18T13:00:00Z",
    motivo: "Diarrea",
    responsable: "vet@x.com",
    ...overrides,
  };
}

function memoryStorage(clinica: Record<string, ClinicalAnimalData> = {}) {
  const state = { clinica, flags: new Set<string>() };
  const storage: LegacyImportStorage = {
    isImported: (a) => state.flags.has(a),
    markImported: (a) => void state.flags.add(a),
    readClinica: () => state.clinica,
    writeClinica: (c) => void (state.clinica = c),
  };
  return { state, storage };
}

function localClinica(...tratamientos: TratamientoRecord[]): Record<string, ClinicalAnimalData> {
  return {
    "C-1": { terneroId: "C-1", tratamientos, vacunas: [], pesajes: [], evaluaciones: [], comportamientos: [], proximasAcciones: [] },
  };
}

function fakeApi(overrides: Partial<TreatmentsApi> = {}): TreatmentsApi & { calls: string[] } {
  const calls: string[] = [];
  // The fake server keeps what was imported, like the real one, so a reload returns it.
  const stored: TreatmentJson[] = [];
  return {
    calls,
    listByArea: async (area) => {
      calls.push(`list:${area}`);
      return stored.filter((t) => t.area === area);
    },
    create: async (body) => {
      calls.push("create");
      return serverTreatment("srv-1", body.calfId, body.area);
    },
    update: async (id) => {
      calls.push(`update:${id}`);
      return serverTreatment(id, "C-1");
    },
    importLegacy: async (items) => {
      calls.push(`import:${items.length}`);
      for (const item of items) {
        stored.push(serverTreatment(`srv-${item.legacyId}`, item.calfId, item.area, { legacyId: item.legacyId ?? null }));
      }
      return { imported: items.length, skipped: 0 };
    },
    ...overrides,
  };
}

describe("treatment store", () => {
  it("loads an area into the cache and serves it per calf", async () => {
    const api = fakeApi({ listByArea: async () => [serverTreatment("a", "C-1"), serverTreatment("b", "C-2")] });
    const store = new TreatmentStore(api, memoryStorage().storage);
    await store.load("GUACHERA");
    assert.deepEqual(store.forCalf("GUACHERA", "C-1").map((r) => r.id), ["a"]);
    assert.deepEqual(store.forCalf("RECRIA", "C-1"), []);
    assert.equal(store.errorFor("GUACHERA"), null);
  });

  it("stays usable when the server is unreachable: empty cache, error recorded, no throw", async () => {
    const api = fakeApi({
      listByArea: async () => {
        throw new Error("Failed to fetch");
      },
    });
    const store = new TreatmentStore(api, memoryStorage().storage);
    await store.load("GUACHERA");
    assert.deepEqual(store.forCalf("GUACHERA", "C-1"), []);
    assert.equal(store.errorFor("GUACHERA"), "Failed to fetch");
  });

  it("adds through the server and caches the server's answer", async () => {
    const api = fakeApi();
    const store = new TreatmentStore(api, memoryStorage().storage);
    await store.add("C-1", [record("local")], "RECRIA", "vet@x.com");
    const [saved] = store.forCalf("RECRIA", "C-1");
    assert.equal(saved.id, "srv-1");
    assert.equal(saved.area, "RECRIA");
  });

  it("sends the acting user's email as author when adding, not the shown name", async () => {
    let sentBy = "";
    const api = fakeApi({
      create: async (body) => {
        sentBy = body.performedBy;
        return serverTreatment("srv-1", body.calfId, body.area);
      },
    });
    const store = new TreatmentStore(api, memoryStorage().storage);
    await store.add("C-1", [record("local", { responsable: "Dr. Marcos Villalba" })], "GUACHERA", "veterinario@campo.com");
    assert.equal(sentBy, "veterinario@campo.com");
  });

  it("sends the acting user's email as author when updating, not the original author", async () => {
    let sentBy = "";
    const api = fakeApi({
      listByArea: async () => [serverTreatment("a", "C-1", "GUACHERA", { createdBy: "Dr. Marcos Villalba" })],
      update: async (id, body) => {
        sentBy = body.performedBy;
        return serverTreatment(id, "C-1");
      },
    });
    const store = new TreatmentStore(api, memoryStorage().storage);
    await store.load("GUACHERA");
    const [current] = store.forCalf("GUACHERA", "C-1");
    await store.update({ ...current, resultado: "Curado" }, "vet.recria@campo.com");
    assert.equal(sentBy, "vet.recria@campo.com");
  });

  it("rethrows the server message when saving fails and caches nothing", async () => {
    const api = fakeApi({
      create: async () => {
        throw new Error("Indicá el motivo del tratamiento.");
      },
    });
    const store = new TreatmentStore(api, memoryStorage().storage);
    await assert.rejects(store.add("C-1", [record("x")], "GUACHERA", "vet@x.com"), /Indicá el motivo del tratamiento\./);
    assert.deepEqual(store.forCalf("GUACHERA", "C-1"), []);
  });

  it("updates through PUT and replaces the cached record", async () => {
    const api = fakeApi({
      listByArea: async () => [serverTreatment("a", "C-1")],
      update: async (id) => serverTreatment(id, "C-1", "GUACHERA", { result: "Curado" }),
    });
    const store = new TreatmentStore(api, memoryStorage().storage);
    await store.load("GUACHERA");
    const [current] = store.forCalf("GUACHERA", "C-1");
    await store.update({ ...current, resultado: "Curado" }, "vet@x.com");
    assert.equal(store.forCalf("GUACHERA", "C-1")[0].resultado, "Curado");
    assert.equal(store.forCalf("GUACHERA", "C-1").length, 1);
  });

  it("refuses to update a record the server does not have", async () => {
    const store = new TreatmentStore(fakeApi(), memoryStorage().storage);
    await assert.rejects(store.update(record("local-only"), "vet@x.com"), /todavía no se sincronizó/);
  });

  it("imports the browser's treatments of the area once, then removes them and sets the flag", async () => {
    const { state, storage } = memoryStorage(localClinica(record("old-g"), record("old-r", { area: "RECRIA" })));
    const api = fakeApi();
    const store = new TreatmentStore(api, storage);
    await store.load("GUACHERA");
    assert.deepEqual(api.calls, ["list:GUACHERA", "import:1", "list:GUACHERA"]);
    assert.deepEqual(state.clinica["C-1"].tratamientos.map((t) => t.id), ["old-r"]);
    assert.ok(state.flags.has("GUACHERA"));
    assert.ok(store.importedAreas().has("GUACHERA"));
    await store.load("GUACHERA");
    assert.equal(api.calls.filter((c) => c.startsWith("import")).length, 1);
  });

  it("keeps in the browser the treatments the server skipped on import", async () => {
    const { state, storage } = memoryStorage(localClinica(record("old-a"), record("old-b")));
    const imported: TreatmentJson[] = [];
    const api = fakeApi({
      listByArea: async () => imported,
      importLegacy: async (items) => {
        // The server accepts old-a and skips old-b (e.g. its calf no longer exists).
        imported.push(serverTreatment("srv-a", "C-1", "GUACHERA", { legacyId: "old-a" }));
        return { imported: 1, skipped: items.length - 1 };
      },
    });
    const store = new TreatmentStore(api, storage);
    await store.load("GUACHERA");
    assert.deepEqual(state.clinica["C-1"].tratamientos.map((t) => t.id), ["old-b"]);
    assert.deepEqual([...store.importedIds()], ["old-a"]);
  });

  it("keeps the local data and retries on the next load when the import fails", async () => {
    const { state, storage } = memoryStorage(localClinica(record("old-g")));
    let failing = true;
    const held: TreatmentJson[] = [];
    const api = fakeApi({
      listByArea: async () => held,
      importLegacy: async (items) => {
        if (failing) throw new Error("boom");
        for (const item of items) held.push(serverTreatment(`srv-${item.legacyId}`, item.calfId, "GUACHERA", { legacyId: item.legacyId ?? null }));
        return { imported: items.length, skipped: 0 };
      },
    });
    const store = new TreatmentStore(api, storage);
    await store.load("GUACHERA");
    assert.equal(state.clinica["C-1"].tratamientos.length, 1);
    assert.equal(state.flags.has("GUACHERA"), false);
    failing = false;
    await store.load("GUACHERA");
    assert.equal(state.clinica["C-1"].tratamientos.length, 0);
    assert.ok(state.flags.has("GUACHERA"));
  });

  it("does not call import when there is nothing local, and flags the area", async () => {
    const { state, storage } = memoryStorage();
    const api = fakeApi();
    await new TreatmentStore(api, storage).load("RECRIA");
    assert.deepEqual(api.calls, ["list:RECRIA"]);
    assert.ok(state.flags.has("RECRIA"));
  });
});

describe("saveProtocolo (feature 026 S10)", () => {
  const memory = (initial?: unknown) => {
    const data = new Map<string, string>();
    if (initial !== undefined) data.set(PROTOCOLOS_KEY, JSON.stringify(initial));
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  };
  const pulgas = {
    id: "P-NEW",
    patologia: "Pulgas",
    prioridadDefault: "MEDIA" as const,
    medicamentos: [{ id: "P-NEW-1", medicamento: "Ivermectina", dosis: "1 ml", via: "SC" as const, frecuencia: "Dosis única", duracionDias: 1 }],
  };

  it("stores the protocol at once, keeping what another screen saved before", () => {
    const other = { ...pulgas, id: "P-OTHER", patologia: "Diarrea" };
    const storage = memory([other]);
    const next = saveProtocolo(pulgas, storage);
    assert.deepEqual(next.map((p) => p.patologia), ["Diarrea", "Pulgas"]);
    assert.deepEqual(JSON.parse(storage.getItem(PROTOCOLOS_KEY) ?? "[]").map((p: { patologia: string }) => p.patologia), ["Diarrea", "Pulgas"]);
  });

  it("replaces a protocol with the same id", () => {
    const storage = memory([pulgas]);
    saveProtocolo({ ...pulgas, patologia: "Pulgas y garrapatas" }, storage);
    assert.deepEqual(JSON.parse(storage.getItem(PROTOCOLOS_KEY) ?? "[]").map((p: { patologia: string }) => p.patologia), ["Pulgas y garrapatas"]);
  });
});
