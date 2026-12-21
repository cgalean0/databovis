import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Ternero } from "../types";
import { DEFAULT_CLINICAL_AREA, filterByArea, stampArea, type ClinicalArea } from "../app/data/clinicalAreas.ts";
import {
  createTreatment,
  importTreatments,
  listTreatmentsByArea,
  recordToCreateRequest,
  recordToUpdateRequest,
  selectLegacyTreatments,
  treatmentToRecord,
  updateTreatment as updateTreatmentRequest,
  withoutTreatmentIds,
  type CreateTreatmentRequest,
  type ImportTreatmentItem,
  type ImportTreatmentsResult,
  type TreatmentJson,
  type UpdateTreatmentRequest,
} from "../api/treatments.ts";
import type {
  AnimalLocalEdits,
  ClinicalAnimalData,
  EvaluacionRecord,
  PesajeRecord,
  ProtocoloMedicamento,
  ProtocoloSanitario,
  TratamientoRecord,
  VacunaRecord,
} from "../app/data/clinicalTypes.ts";

const STORAGE_KEYS = {
  clinica: "databovis.guachera.clinica.v1",
  /** Per-area flag: the browser's treatments of that area were imported to the server. */
  treatmentsImported: "databovis.clinica.treatmentsImported.v1",
  protocolos: "databovis.guachera.protocolos.v1",
  animalEdits: "databovis.guachera.animalEdits.v1",
} as const;

const SEED_PROTOCOLOS: ProtocoloSanitario[] = [
  {
    id: "PROT-NEUMONIA-01",
    patologia: "Neumonía",
    prioridadDefault: "ALTA",
    observaciones: "Esquema terapéutico base para síndrome respiratorio bovino en guachera.",
    medicamentos: [
      {
        id: "PMED-01",
        medicamento: "Florfenicol 30%",
        dosis: "2 ml / 15 kg",
        via: "IM",
        frecuencia: "c/48h",
        duracionDias: 4,
        observaciones: "Antibiótico de primera línea",
      },
      {
        id: "PMED-02",
        medicamento: "Flunixin meglumina",
        dosis: "2 ml / 45 kg",
        via: "IM",
        frecuencia: "c/24h",
        duracionDias: 3,
        observaciones: "Antiinflamatorio y antipirético",
      },
      {
        id: "PMED-03",
        medicamento: "Bromhexina",
        dosis: "3 ml",
        via: "IM",
        frecuencia: "c/24h",
        duracionDias: 3,
        observaciones: "Mucolítico coadyuvante",
      },
    ],
  },
];

function emptyClinica(terneroId: string): ClinicalAnimalData {
  return {
    terneroId,
    tratamientos: [],
    vacunas: [],
    pesajes: [],
    evaluaciones: [],
    comportamientos: [],
    proximasAcciones: [],
  };
}

function readStorage<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private mode failures without breaking UI.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const PRIORIDADES = new Set(["ALTA", "MEDIA", "BAJA"]);
const VIAS = new Set(["IM", "IV", "SC", "Oral", "Tópico"]);

function isClinicaAnimalData(value: unknown): value is ClinicalAnimalData {
  if (!isRecord(value)) return false;
  return (
    typeof value.terneroId === "string" &&
    Array.isArray(value.tratamientos) &&
    Array.isArray(value.vacunas) &&
    Array.isArray(value.pesajes) &&
    Array.isArray(value.evaluaciones) &&
    Array.isArray(value.comportamientos) &&
    Array.isArray(value.proximasAcciones)
  );
}

function isClinicaMap(value: unknown): value is Record<string, ClinicalAnimalData> {
  return isRecord(value) && Object.values(value).every(isClinicaAnimalData);
}

function isAnimalLocalEdits(value: unknown): value is AnimalLocalEdits {
  if (!isRecord(value)) return false;
  const stringFields = [
    "caravana",
    "botonIdentificatorio",
    "vacaMadre",
    "etapaActual",
    "responsable",
    "fechaActualizacion",
  ] as const;
  if (stringFields.some((key) => value[key] !== undefined && typeof value[key] !== "string")) {
    return false;
  }
  if (value.peso !== undefined && (typeof value.peso !== "number" || Number.isNaN(value.peso))) {
    return false;
  }
  return true;
}

function isAnimalEditsMap(value: unknown): value is Record<string, AnimalLocalEdits> {
  return isRecord(value) && Object.values(value).every(isAnimalLocalEdits);
}

function isProtocoloMedicamento(value: unknown): value is ProtocoloMedicamento {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.medicamento === "string" &&
    typeof value.dosis === "string" &&
    typeof value.frecuencia === "string" &&
    typeof value.via === "string" &&
    VIAS.has(value.via)
  );
}

function isProtocoloSanitario(value: unknown): value is ProtocoloSanitario {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.patologia === "string" &&
    typeof value.prioridadDefault === "string" &&
    PRIORIDADES.has(value.prioridadDefault) &&
    Array.isArray(value.medicamentos) &&
    value.medicamentos.every(isProtocoloMedicamento)
  );
}

function isProtocolosArray(value: unknown): value is ProtocoloSanitario[] {
  return Array.isArray(value) && value.every(isProtocoloSanitario);
}

export function readAnimalEdits(): Record<string, AnimalLocalEdits> {
  return readStorage(STORAGE_KEYS.animalEdits, {}, isAnimalEditsMap);
}

export function mergeAnimalEdits(ternero: Ternero, edits: AnimalLocalEdits): Ternero {
  const merged: Ternero = { ...ternero };
  if (edits.caravana !== undefined) merged.caravana = edits.caravana;
  if (edits.botonIdentificatorio !== undefined) merged.botonIdentificatorio = edits.botonIdentificatorio;
  if (edits.vacaMadre !== undefined) merged.vacaMadre = edits.vacaMadre;
  if (edits.peso !== undefined) merged.peso = edits.peso;
  if (edits.etapaActual !== undefined) merged.etapaActual = edits.etapaActual;
  return merged;
}

export const PROTOCOLOS_KEY = STORAGE_KEYS.protocolos;

type ProtocolStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * Saves a protocol in storage at once (feature 026 S10): the screen that saves it may close
 * right after, and another screen may have saved its own protocols meanwhile, so it starts
 * from what is stored, not from this screen's copy. Returns the stored list.
 */
export function saveProtocolo(
  protocolo: ProtocoloSanitario,
  storage: ProtocolStorage | undefined = typeof window === "undefined" ? undefined : window.localStorage,
): ProtocoloSanitario[] {
  let current: ProtocoloSanitario[] = SEED_PROTOCOLOS;
  try {
    const raw = storage?.getItem(PROTOCOLOS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (isProtocolosArray(parsed)) current = parsed;
  } catch {
    // Unreadable storage: start from the seed, as on first load.
  }
  const next = current.some((p) => p.id === protocolo.id)
    ? current.map((p) => (p.id === protocolo.id ? protocolo : p))
    : [...current, protocolo];
  try {
    storage?.setItem(PROTOCOLOS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private mode failures without breaking UI.
  }
  return next;
}

export function nextClinicalId(prefix = "EVT"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ── Treatments live on the server ───────────────────────────────
// An in-memory cache per area feeds the synchronous getters; writes go to the server and the
// cache takes the server's answer. Everything else in the clinical store stays in localStorage.

export interface TreatmentsApi {
  listByArea(area: ClinicalArea): Promise<TreatmentJson[]>;
  create(body: CreateTreatmentRequest): Promise<TreatmentJson>;
  update(id: string, body: UpdateTreatmentRequest): Promise<TreatmentJson>;
  importLegacy(items: ImportTreatmentItem[]): Promise<ImportTreatmentsResult>;
}

export interface LegacyImportStorage {
  isImported(area: ClinicalArea): boolean;
  markImported(area: ClinicalArea): void;
  readClinica(): Record<string, ClinicalAnimalData>;
  writeClinica(clinica: Record<string, ClinicalAnimalData>): void;
}

const httpTreatmentsApi: TreatmentsApi = {
  listByArea: listTreatmentsByArea,
  create: createTreatment,
  update: updateTreatmentRequest,
  importLegacy: importTreatments,
};

const browserImportStorage: LegacyImportStorage = {
  isImported: (area) => {
    try {
      return typeof window !== "undefined" && window.localStorage.getItem(`${STORAGE_KEYS.treatmentsImported}.${area}`) === "1";
    } catch {
      return false;
    }
  },
  markImported: (area) => writeStorage(`${STORAGE_KEYS.treatmentsImported}.${area}`, 1),
  readClinica: () => readStorage(STORAGE_KEYS.clinica, {}, isClinicaMap),
  writeClinica: (clinica) => writeStorage(STORAGE_KEYS.clinica, clinica),
};

const TREATMENT_AREAS: readonly ClinicalArea[] = ["GUACHERA", "RECRIA"];
const STALE_AFTER_MS = 30_000;

interface AreaCache {
  byCalf: Map<string, TratamientoRecord[]>;
  loadedAt: number | null;
  error: string | null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "No se pudo conectar con el servidor.";
}

export class TreatmentStore {
  private readonly areas = new Map<ClinicalArea, AreaCache>();
  private readonly listeners = new Set<() => void>();
  private readonly inflight = new Map<ClinicalArea, Promise<void>>();
  private readonly imported = new Set<ClinicalArea>();
  /** Browser treatment ids the server holds as legacyId; only these are dropped locally. */
  private readonly importedIdSet = new Set<string>();
  private version = 0;
  private importVersion = 0;

  private readonly api: TreatmentsApi;
  private readonly storage: LegacyImportStorage;
  private readonly now: () => number;

  constructor(api: TreatmentsApi, storage: LegacyImportStorage, now: () => number = Date.now) {
    this.api = api;
    this.storage = storage;
    this.now = now;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getVersion = (): number => this.version;
  getImportVersion = (): number => this.importVersion;
  importedAreas = (): ReadonlySet<ClinicalArea> => this.imported;
  importedIds = (): ReadonlySet<string> => this.importedIdSet;

  forCalf(area: ClinicalArea, calfId: string): TratamientoRecord[] {
    return this.areas.get(area)?.byCalf.get(calfId) ?? [];
  }

  errorFor(area: ClinicalArea): string | null {
    return this.areas.get(area)?.error ?? null;
  }

  /** Loads the area unless it is fresh; a failure keeps the cache, records the error and never throws. */
  ensureLoaded(area: ClinicalArea): Promise<void> {
    const cache = this.areas.get(area);
    if (cache?.loadedAt != null && this.now() - cache.loadedAt < STALE_AFTER_MS) return Promise.resolve();
    return this.load(area);
  }

  load(area: ClinicalArea): Promise<void> {
    const running = this.inflight.get(area);
    if (running) return running;
    const task = this.runLoad(area).finally(() => this.inflight.delete(area));
    this.inflight.set(area, task);
    return task;
  }

  private async runLoad(area: ClinicalArea): Promise<void> {
    try {
      this.setRecords(area, await this.api.listByArea(area));
      if (await this.importLegacy(area)) {
        const fresh = await this.api.listByArea(area);
        this.setRecords(area, fresh);
        this.finishImport(area, fresh);
      }
    } catch (error) {
      const cache = this.areas.get(area) ?? { byCalf: new Map(), loadedAt: null, error: null };
      this.areas.set(area, { ...cache, error: errorMessage(error) });
      this.emit();
    }
  }

  /** Sends the browser's treatments of the area once; a failure keeps them and retries on the next load. */
  private async importLegacy(area: ClinicalArea): Promise<boolean> {
    if (this.storage.isImported(area)) return false;
    const clinica = this.storage.readClinica();
    const { items } = selectLegacyTreatments(clinica, area);
    if (items.length === 0) {
      this.storage.markImported(area);
      return false;
    }
    try {
      await this.api.importLegacy(items);
    } catch {
      return false;
    }
    return true;
  }

  /**
   * Removes from the browser only the treatments the server now holds (by legacyId); one the server
   * skipped stays local and visible, so nothing is lost silently.
   */
  private finishImport(area: ClinicalArea, onServer: TreatmentJson[]): void {
    const ids = new Set(onServer.map((t) => t.legacyId).filter((id): id is string => !!id));
    this.storage.writeClinica(withoutTreatmentIds(this.storage.readClinica(), ids));
    this.storage.markImported(area);
    this.imported.add(area);
    for (const id of ids) this.importedIdSet.add(id);
    this.importVersion += 1;
  }

  private setRecords(area: ClinicalArea, treatments: TreatmentJson[]): void {
    const byCalf = new Map<string, TratamientoRecord[]>();
    for (const treatment of treatments) this.put(byCalf, treatmentToRecord(treatment));
    this.areas.set(area, { byCalf, loadedAt: this.now(), error: null });
    this.emit();
  }

  private put(byCalf: Map<string, TratamientoRecord[]>, record: TratamientoRecord): void {
    const list = byCalf.get(record.terneroId) ?? [];
    const index = list.findIndex((r) => r.id === record.id);
    byCalf.set(
      record.terneroId,
      index >= 0 ? list.map((r, i) => (i === index ? record : r)) : [...list, record]
    );
  }

  private cacheFor(area: ClinicalArea): AreaCache {
    let cache = this.areas.get(area);
    if (!cache) {
      cache = { byCalf: new Map(), loadedAt: null, error: null };
      this.areas.set(area, cache);
    }
    return cache;
  }

  /**
   * Creates each record on the server, in order; rethrows the server's error at the first failure.
   * `performedBy` is the acting user's email: the server checks it against the staff directory,
   * while `responsable` stays the name shown in the history.
   */
  async add(calfId: string, records: TratamientoRecord[], area: ClinicalArea, performedBy: string): Promise<void> {
    for (const record of stampArea(records, area)) {
      const saved = await this.api.create({ ...recordToCreateRequest({ ...record, terneroId: calfId }, area), performedBy });
      this.put(this.cacheFor(area).byCalf, treatmentToRecord(saved));
      this.emit();
    }
  }

  /** Saves an edit; `performedBy` is the acting user's email, whoever created the treatment. */
  async update(updated: TratamientoRecord, performedBy: string): Promise<void> {
    const area = updated.area ?? DEFAULT_CLINICAL_AREA;
    const cache = this.cacheFor(area);
    const current = cache.byCalf.get(updated.terneroId)?.find((r) => r.id === updated.id);
    if (!current) throw new Error("El tratamiento todavía no se sincronizó con el servidor. Probá de nuevo en unos segundos.");
    const knownDrugIds = new Set((current.medicamentos ?? []).map((m) => m.id));
    const saved = await this.api.update(updated.id, { ...recordToUpdateRequest(updated, knownDrugIds), performedBy });
    this.put(cache.byCalf, treatmentToRecord(saved));
    this.emit();
  }

  private emit(): void {
    this.version += 1;
    for (const listener of this.listeners) listener();
  }
}

const treatmentStore = new TreatmentStore(httpTreatmentsApi, browserImportStorage);

/**
 * Loads an area's treatments, importing the browser's old ones first. Screens that only read the
 * server (like today's doses) call it so the import never waits for a clinical screen to open.
 */
export function syncTreatments(area: ClinicalArea): Promise<void> {
  return treatmentStore.ensureLoaded(area);
}

/**
 * `actingEmail` is the active user's email: the server authorizes treatment writes by the
 * author's email (spec 024 S8), so it goes as author; the shown name stays in `responsable`.
 */
export function useClinicalLocalStore(actingEmail: string) {
  const [clinicaByTernero, setClinicaByTernero] = useState<Record<string, ClinicalAnimalData>>(() =>
    readStorage(STORAGE_KEYS.clinica, {}, isClinicaMap)
  );
  const [protocolos, setProtocolos] = useState<ProtocoloSanitario[]>(() =>
    readStorage(STORAGE_KEYS.protocolos, SEED_PROTOCOLOS, isProtocolosArray)
  );
  const [animalEdits, setAnimalEdits] = useState<Record<string, AnimalLocalEdits>>(() =>
    readStorage(STORAGE_KEYS.animalEdits, {}, isAnimalEditsMap)
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.clinica, clinicaByTernero);
  }, [clinicaByTernero]);

  // Treatments come from the server; the cache is shared by every instance of this hook.
  const treatmentsVersion = useSyncExternalStore(treatmentStore.subscribe, treatmentStore.getVersion, treatmentStore.getVersion);
  const importVersion = useSyncExternalStore(
    treatmentStore.subscribe,
    treatmentStore.getImportVersion,
    treatmentStore.getImportVersion
  );

  useEffect(() => {
    for (const area of TREATMENT_AREAS) void treatmentStore.ensureLoaded(area);
  }, []);

  // Once the browser's treatments are on the server, drop them from this instance's copy so a later
  // write of the clinical map cannot bring them back.
  useEffect(() => {
    const imported = treatmentStore.importedIds();
    if (imported.size === 0) return;
    setClinicaByTernero((prev) => withoutTreatmentIds(prev, imported));
  }, [importVersion]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.protocolos, protocolos);
  }, [protocolos]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.animalEdits, animalEdits);
  }, [animalEdits]);

  // Treatments are filtered by the area that recorded them (default GUACHERA), so each
  // area's views show only its own records even when a calf moved between areas.
  // Server treatments first, then any browser ones still waiting to be imported.
  const getClinica = useCallback(
    (terneroId: string, area: ClinicalArea = DEFAULT_CLINICAL_AREA): ClinicalAnimalData => {
      const data = clinicaByTernero[terneroId] ?? emptyClinica(terneroId);
      return {
        ...data,
        tratamientos: [...treatmentStore.forCalf(area, terneroId), ...filterByArea(data.tratamientos, area)],
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the cache changes with treatmentsVersion
    [clinicaByTernero, treatmentsVersion]
  );

  const mutateAnimalClinica = useCallback(
    (terneroId: string, updater: (current: ClinicalAnimalData) => ClinicalAnimalData) => {
      setClinicaByTernero((prev) => {
        const current = prev[terneroId] ?? emptyClinica(terneroId);
        return { ...prev, [terneroId]: updater(current) };
      });
    },
    []
  );

  // Both reject with the server's message so the form can show it.
  const addTratamientos = useCallback(
    async (terneroId: string, records: TratamientoRecord[], area: ClinicalArea = DEFAULT_CLINICAL_AREA): Promise<void> => {
      if (records.length === 0) return;
      await treatmentStore.add(terneroId, records, area, actingEmail);
    },
    [actingEmail]
  );

  const updateTratamiento = useCallback(
    async (terneroId: string, updated: TratamientoRecord): Promise<void> => {
      await treatmentStore.update({ ...updated, terneroId }, actingEmail);
    },
    [actingEmail]
  );

  const addVacuna = useCallback(
    (terneroId: string, record: VacunaRecord) => {
      mutateAnimalClinica(terneroId, (c) => ({ ...c, vacunas: [...c.vacunas, record] }));
    },
    [mutateAnimalClinica]
  );

  const updateVacuna = useCallback(
    (terneroId: string, updated: VacunaRecord) => {
      mutateAnimalClinica(terneroId, (c) => ({
        ...c,
        vacunas: c.vacunas.map((v) => (v.id === updated.id ? updated : v)),
      }));
    },
    [mutateAnimalClinica]
  );

  const addPesaje = useCallback(
    (terneroId: string, record: PesajeRecord) => {
      mutateAnimalClinica(terneroId, (c) => ({ ...c, pesajes: [...c.pesajes, record] }));
    },
    [mutateAnimalClinica]
  );

  const updatePesaje = useCallback(
    (terneroId: string, updated: PesajeRecord) => {
      mutateAnimalClinica(terneroId, (c) => ({
        ...c,
        pesajes: c.pesajes.map((p) => (p.id === updated.id ? updated : p)),
      }));
    },
    [mutateAnimalClinica]
  );

  const addEvaluacion = useCallback(
    (terneroId: string, record: EvaluacionRecord) => {
      mutateAnimalClinica(terneroId, (c) => ({ ...c, evaluaciones: [...c.evaluaciones, record] }));
    },
    [mutateAnimalClinica]
  );

  const updateEvaluacion = useCallback(
    (terneroId: string, updated: EvaluacionRecord) => {
      mutateAnimalClinica(terneroId, (c) => ({
        ...c,
        evaluaciones: c.evaluaciones.map((e) => (e.id === updated.id ? updated : e)),
      }));
    },
    [mutateAnimalClinica]
  );

  const upsertProtocolo = useCallback((protocolo: ProtocoloSanitario) => {
    setProtocolos(saveProtocolo(protocolo));
  }, []);

  const deleteProtocolo = useCallback((protocoloId: string) => {
    setProtocolos((prev) => prev.filter((p) => p.id !== protocoloId));
  }, []);

  const saveAnimalEdits = useCallback(
    (terneroId: string, edits: AnimalLocalEdits, responsable?: string) => {
      setAnimalEdits((prev) => {
        const current = prev[terneroId];
        return {
          ...prev,
          [terneroId]: {
            ...current,
            ...edits,
            responsable: responsable ?? edits.responsable ?? current?.responsable,
            fechaActualizacion: new Date().toISOString(),
          },
        };
      });
    },
    []
  );

  const applyAnimalEdits = useCallback(
    (ternero: Ternero): Ternero => {
      const edits = animalEdits[ternero.id];
      return edits ? mergeAnimalEdits(ternero, edits) : ternero;
    },
    [animalEdits]
  );

  return {
    protocolos,
    /** Why the treatments could not be loaded from the server (null when they loaded). */
    treatmentsError: treatmentStore.errorFor("GUACHERA") ?? treatmentStore.errorFor("RECRIA"),
    getClinica,
    addTratamientos,
    updateTratamiento,
    addVacuna,
    updateVacuna,
    addPesaje,
    updatePesaje,
    addEvaluacion,
    updateEvaluacion,
    upsertProtocolo,
    deleteProtocolo,
    saveAnimalEdits,
    applyAnimalEdits,
  };
}
