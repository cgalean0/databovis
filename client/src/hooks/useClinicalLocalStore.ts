import { useCallback, useEffect, useState } from "react";
import type { Ternero } from "../types";
import { DEFAULT_CLINICAL_AREA, filterByArea, stampArea, type ClinicalArea } from "../app/data/clinicalAreas";
import type {
  AnimalLocalEdits,
  ClinicalAnimalData,
  EvaluacionRecord,
  PesajeRecord,
  ProtocoloMedicamento,
  ProtocoloSanitario,
  TratamientoRecord,
  VacunaRecord,
} from "../app/data/clinicalTypes";

const STORAGE_KEYS = {
  clinica: "databovis.guachera.clinica.v1",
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

export function nextClinicalId(prefix = "EVT"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function useClinicalLocalStore() {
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

  useEffect(() => {
    writeStorage(STORAGE_KEYS.protocolos, protocolos);
  }, [protocolos]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.animalEdits, animalEdits);
  }, [animalEdits]);

  // Treatments are filtered by the area that recorded them (default GUACHERA), so each
  // area's views show only its own records even when a calf moved between areas.
  const getClinica = useCallback(
    (terneroId: string, area: ClinicalArea = DEFAULT_CLINICAL_AREA): ClinicalAnimalData => {
      const data = clinicaByTernero[terneroId] ?? emptyClinica(terneroId);
      return { ...data, tratamientos: filterByArea(data.tratamientos, area) };
    },
    [clinicaByTernero]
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

  const addTratamientos = useCallback(
    (terneroId: string, records: TratamientoRecord[], area: ClinicalArea = DEFAULT_CLINICAL_AREA) => {
      if (records.length === 0) return;
      mutateAnimalClinica(terneroId, (c) => ({
        ...c,
        tratamientos: [...c.tratamientos, ...stampArea(records, area)],
      }));
    },
    [mutateAnimalClinica]
  );

  const updateTratamiento = useCallback(
    (terneroId: string, updated: TratamientoRecord) => {
      mutateAnimalClinica(terneroId, (c) => ({
        ...c,
        tratamientos: c.tratamientos.map((t) => (t.id === updated.id ? updated : t)),
      }));
    },
    [mutateAnimalClinica]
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
    setProtocolos((prev) => {
      const exists = prev.some((p) => p.id === protocolo.id);
      return exists ? prev.map((p) => (p.id === protocolo.id ? protocolo : p)) : [...prev, protocolo];
    });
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
