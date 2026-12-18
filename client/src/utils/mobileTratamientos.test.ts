import assert from "node:assert/strict";
import { it } from "node:test";
import type {
  ClinicalAnimalData,
  ProtocoloMedicamento,
  TratamientoRecord,
  ViaMedicamento,
} from "../app/data/clinicalTypes.ts";
import type { Ternero } from "../types/ternero.ts";
import {
  countTimelineEvents,
  countTreatmentCards,
  daysRemainingInclusive,
  flattenTratamientos,
  formatDateRange,
  formatDoseBar,
  formatRemainingDays,
  remainingDaysBadge,
} from "./mobileTratamientos.ts";

const TODAY = new Date(2026, 11, 18);

function tratamiento(overrides: Partial<TratamientoRecord> = {}): TratamientoRecord {
  return {
    id: "REC-1",
    terneroId: "T-1",
    medicamento: "Florfenicol 30%",
    dosis: "3 mL",
    via: "IM",
    frecuencia: "c/24h",
    fechaInicio: "2026-12-15",
    motivo: "Neumonía",
    responsable: "Dra. Pérez",
    ...overrides,
  };
}

/** Los tres fármacos del seed PROT-NEUMONIA-01. */
function protocoloNeumonia(): ProtocoloMedicamento[] {
  return [
    {
      id: "PMED-01",
      medicamento: "Florfenicol 30%",
      dosis: "3 mL",
      via: "IM",
      frecuencia: "c/24h",
      duracionDias: 5,
    },
    {
      id: "PMED-02",
      medicamento: "Flunixin meglumina",
      dosis: "2 mL / 45 kg",
      via: "IV",
      frecuencia: "c/24h",
      duracionDias: 3,
    },
    {
      id: "PMED-03",
      medicamento: "Bromhexina",
      dosis: "2 mL",
      via: "Oral",
      frecuencia: "c/12h",
      duracionDias: 7,
    },
  ];
}

function ternero(overrides: Partial<Ternero> = {}): Ternero {
  return { id: "T-1", peso: 45, ...overrides } as Ternero;
}

function dataVacia(overrides: Partial<ClinicalAnimalData> = {}): ClinicalAnimalData {
  return {
    terneroId: "T-1",
    tratamientos: [],
    vacunas: [],
    pesajes: [],
    evaluaciones: [],
    comportamientos: [],
    proximasAcciones: [],
    ...overrides,
  };
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

// ── 2.1 Flattening ──────────────────────────────────────────────

it("un registro con 3 medicamentos produce exactamente 3 tarjetas con los campos del fármaco y del registro", () => {
  const record = tratamiento({
    id: "REC-3",
    patologia: "Neumonía",
    prioridad: "ALTA",
    fechaInicio: "2026-12-15",
    fechaFin: "2026-12-20",
    motivo: "Neumonía respiratoria",
    responsable: "Dra. Pérez",
    resultado: "Mejorando",
    medicamentos: protocoloNeumonia(),
  });

  const cards = flattenTratamientos([record], TODAY);

  assert.equal(cards.length, 3);
  assert.deepEqual(
    cards.map((c) => ({
      key: c.key,
      recordId: c.recordId,
      medicamentoId: c.medicamentoId,
      medicamento: c.medicamento,
      dosis: c.dosis,
      via: c.via,
      frecuencia: c.frecuencia,
      patologia: c.patologia,
      prioridad: c.prioridad,
      fechaInicio: c.fechaInicio,
      fechaFin: c.fechaFin,
      motivo: c.motivo,
      responsable: c.responsable,
      resultado: c.resultado,
    })),
    [
      {
        key: "REC-3:PMED-01",
        recordId: "REC-3",
        medicamentoId: "PMED-01",
        medicamento: "Florfenicol 30%",
        dosis: "3 mL",
        via: "IM",
        frecuencia: "c/24h",
        patologia: "Neumonía",
        prioridad: "ALTA",
        fechaInicio: "2026-12-15",
        fechaFin: "2026-12-20",
        motivo: "Neumonía respiratoria",
        responsable: "Dra. Pérez",
        resultado: "Mejorando",
      },
      {
        key: "REC-3:PMED-02",
        recordId: "REC-3",
        medicamentoId: "PMED-02",
        medicamento: "Flunixin meglumina",
        dosis: "2 mL / 45 kg",
        via: "IV",
        frecuencia: "c/24h",
        patologia: "Neumonía",
        prioridad: "ALTA",
        fechaInicio: "2026-12-15",
        fechaFin: "2026-12-20",
        motivo: "Neumonía respiratoria",
        responsable: "Dra. Pérez",
        resultado: "Mejorando",
      },
      {
        key: "REC-3:PMED-03",
        recordId: "REC-3",
        medicamentoId: "PMED-03",
        medicamento: "Bromhexina",
        dosis: "2 mL",
        via: "Oral",
        frecuencia: "c/12h",
        patologia: "Neumonía",
        prioridad: "ALTA",
        fechaInicio: "2026-12-15",
        fechaFin: "2026-12-20",
        motivo: "Neumonía respiratoria",
        responsable: "Dra. Pérez",
        resultado: "Mejorando",
      },
    ],
  );
});

it("un registro con medicamentos vacío o ausente produce 1 tarjeta legacy con medicamentoId null", () => {
  const vacio = tratamiento({
    id: "REC-VACIO",
    medicamento: "Amoxicilina",
    dosis: "4 mL",
    via: "SC",
    frecuencia: "c/24h",
    fechaInicio: "2026-12-15",
    motivo: "Infección",
    responsable: "Vet. Gómez",
    medicamentos: [],
  });
  const ausente = tratamiento({
    id: "REC-AUSENTE",
    fechaInicio: "2026-12-14",
    fechaFin: "2026-12-19",
    patologia: "Diarrea",
    prioridad: "MEDIA",
    motivo: "Diarrea neonatal",
    responsable: "Dra. Pérez",
  });

  const cards = flattenTratamientos([vacio, ausente], TODAY);

  assert.equal(cards.length, 2);
  assert.deepEqual(
    cards.map((c) => ({
      key: c.key,
      recordId: c.recordId,
      medicamentoId: c.medicamentoId,
      medicamento: c.medicamento,
      dosis: c.dosis,
      via: c.via,
      frecuencia: c.frecuencia,
      patologia: c.patologia,
      prioridad: c.prioridad,
      fechaInicio: c.fechaInicio,
      fechaFin: c.fechaFin,
      motivo: c.motivo,
      responsable: c.responsable,
    })),
    [
      {
        key: "REC-VACIO",
        recordId: "REC-VACIO",
        medicamentoId: null,
        medicamento: "Amoxicilina",
        dosis: "4 mL",
        via: "SC",
        frecuencia: "c/24h",
        patologia: undefined,
        prioridad: undefined,
        fechaInicio: "2026-12-15",
        fechaFin: undefined,
        motivo: "Infección",
        responsable: "Vet. Gómez",
      },
      {
        key: "REC-AUSENTE",
        recordId: "REC-AUSENTE",
        medicamentoId: null,
        medicamento: "Florfenicol 30%",
        dosis: "3 mL",
        via: "IM",
        frecuencia: "c/24h",
        patologia: "Diarrea",
        prioridad: "MEDIA",
        fechaInicio: "2026-12-14",
        fechaFin: "2026-12-19",
        motivo: "Diarrea neonatal",
        responsable: "Dra. Pérez",
      },
    ],
  );
});

it("las claves son únicas: record:medicamento, record legacy y fármacos homónimos no colisionan", () => {
  const homonimos = tratamiento({
    id: "REC-A",
    medicamentos: [
      { id: "PMED-01", medicamento: "Bromhexina", dosis: "2 mL", via: "Oral", frecuencia: "c/12h" },
      { id: "PMED-02", medicamento: "Bromhexina", dosis: "3 mL", via: "Oral", frecuencia: "c/8h" },
    ],
  });
  const legacy = tratamiento({ id: "REC-B", medicamento: "Bromhexina", medicamentos: undefined });

  const cards = flattenTratamientos([homonimos, legacy], TODAY);
  const keys = cards.map((c) => c.key);

  assert.deepEqual(keys, ["REC-A:PMED-01", "REC-A:PMED-02", "REC-B"]);
  assert.equal(new Set(keys).size, keys.length);
});

it("un registro de 3 fármacos más uno legacy da 4 tarjetas, más reciente primero y orden de fármacos preservado", () => {
  const legacyViejo = tratamiento({
    id: "REC-OLD",
    medicamento: "Amoxicilina",
    fechaInicio: "2026-12-10",
  });
  const tripleNuevo = tratamiento({
    id: "REC-NEW",
    fechaInicio: "2026-12-15",
    medicamentos: protocoloNeumonia(),
  });

  const cards = flattenTratamientos([legacyViejo, tripleNuevo], TODAY);

  assert.equal(cards.length, 4);
  assert.deepEqual(
    cards.map((c) => c.key),
    ["REC-NEW:PMED-01", "REC-NEW:PMED-02", "REC-NEW:PMED-03", "REC-OLD"],
  );
  assert.deepEqual(
    cards.map((c) => c.medicamento),
    ["Florfenicol 30%", "Flunixin meglumina", "Bromhexina", "Amoxicilina"],
  );
});

it("con igual fechaInicio se conserva el orden de entrada y el array de entrada no se muta", () => {
  const primero = tratamiento({
    id: "REC-PRIMERO",
    fechaInicio: "2026-12-15",
    medicamentos: protocoloNeumonia(),
  });
  const segundo = tratamiento({
    id: "REC-SEGUNDO",
    medicamento: "Amoxicilina",
    fechaInicio: "2026-12-15",
  });
  const antiguo = tratamiento({ id: "REC-ANTIGUO", fechaInicio: "2026-12-01" });
  const entrada = [antiguo, primero, segundo];
  const snapshot = deepFreeze(structuredClone(entrada));
  deepFreeze(entrada);

  const cards = flattenTratamientos(entrada, TODAY);

  assert.deepEqual(
    cards.map((c) => c.key),
    [
      "REC-PRIMERO:PMED-01",
      "REC-PRIMERO:PMED-02",
      "REC-PRIMERO:PMED-03",
      "REC-SEGUNDO",
      "REC-ANTIGUO",
    ],
  );
  assert.deepEqual(entrada, snapshot);
  assert.deepEqual(
    entrada.map((r) => r.id),
    ["REC-ANTIGUO", "REC-PRIMERO", "REC-SEGUNDO"],
  );
});

// ── 2.3 Estado a nivel de registro ──────────────────────────────

it("un registro activo deja todas sus tarjetas en estado activo", () => {
  const activo = tratamiento({
    id: "REC-ACTIVO",
    fechaFin: "2026-12-20",
    medicamentos: protocoloNeumonia(),
  });
  const legacyActivo = tratamiento({
    id: "REC-LEGACY-ACTIVO",
    fechaInicio: "2026-12-16",
    fechaFin: "2026-12-18",
  });

  const cards = flattenTratamientos([activo, legacyActivo], TODAY);

  assert.equal(cards.length, 4);
  assert.deepEqual(
    cards.map((c) => c.estado),
    ["activo", "activo", "activo", "activo"],
  );
});

it("un registro finalizado por Curado o por fechaFin vencida deja todas sus tarjetas en finalizado", () => {
  const curado = tratamiento({
    id: "REC-CURADO",
    fechaFin: "2099-12-31",
    resultado: "Curado",
    medicamentos: protocoloNeumonia(),
  });
  const vencido = tratamiento({
    id: "REC-VENCIDO",
    fechaInicio: "2026-12-10",
    fechaFin: "2026-12-17",
  });

  const cards = flattenTratamientos([curado, vencido], TODAY);

  assert.equal(cards.length, 4);
  assert.deepEqual(
    cards.map((c) => ({ key: c.key, estado: c.estado })),
    [
      { key: "REC-CURADO:PMED-01", estado: "finalizado" },
      { key: "REC-CURADO:PMED-02", estado: "finalizado" },
      { key: "REC-CURADO:PMED-03", estado: "finalizado" },
      { key: "REC-VENCIDO", estado: "finalizado" },
    ],
  );
});

it("fármacos con distinta duracionDias no pueden partir el estado del registro", () => {
  const mixto = tratamiento({
    id: "REC-MIXTO",
    fechaFin: "2026-12-20",
    medicamentos: [
      { id: "PMED-CORTO", medicamento: "A", dosis: "1 mL", via: "IM", frecuencia: "c/24h", duracionDias: 1 },
      { id: "PMED-MEDIO", medicamento: "B", dosis: "2 mL", via: "IV", frecuencia: "c/24h", duracionDias: 3 },
      { id: "PMED-LARGO", medicamento: "C", dosis: "3 mL", via: "Oral", frecuencia: "c/12h", duracionDias: 30 },
    ],
  });

  const cards = flattenTratamientos([mixto], new Date(2026, 11, 25));

  assert.equal(cards.length, 3);
  assert.deepEqual(
    cards.map((c) => c.estado),
    ["finalizado", "finalizado", "finalizado"],
  );
});

// ── 2.4 Barra de dosis ──────────────────────────────────────────

it("formatDoseBar une dosis, vía y frecuencia con separador central", () => {
  assert.equal(
    formatDoseBar({ dosis: "3 mL", via: "IM", frecuencia: "c/24h" }),
    "3 mL · IM · c/24h",
  );
  assert.equal(
    formatDoseBar({ dosis: "2 mL / 45 kg", via: "IM", frecuencia: "c/24h" }),
    "2 mL / 45 kg · IM · c/24h",
  );
});

it("formatDoseBar descarta partes vacías o en blanco", () => {
  assert.equal(formatDoseBar({ dosis: "", via: "IM", frecuencia: "  " }), "IM");
  assert.equal(formatDoseBar({ dosis: " ", via: "IV", frecuencia: "c/12h" }), "IV · c/12h");
  assert.equal(formatDoseBar({ dosis: "3 mL", via: "" as ViaMedicamento, frecuencia: "" }), "3 mL");
  assert.equal(
    formatDoseBar({ dosis: " ", via: "" as ViaMedicamento, frecuencia: "  " }),
    "",
  );
});

// ── 2.5 Rango de fechas ─────────────────────────────────────────

it("formatDateRange muestra inicio dd/mm y fin dd/mm/yyyy separados por flecha", () => {
  assert.equal(formatDateRange("2026-12-17", "2026-12-20"), "17/12 → 20/12/2026");
});

it("formatDateRange muestra dd/mm → — cuando fechaFin falta o es inválida", () => {
  assert.equal(formatDateRange("2026-12-17", undefined), "17/12 → —");
  assert.equal(formatDateRange("2026-12-17", ""), "17/12 → —");
  assert.equal(formatDateRange("2026-12-17", "no-es-una-fecha"), "17/12 → —");
});

it("formatDateRange muestra — cuando fechaInicio es inválida", () => {
  assert.equal(formatDateRange("no-es-una-fecha", "2026-12-20"), "—");
  assert.equal(formatDateRange("", undefined), "—");
});

// ── 2.6 Días restantes inclusivos ───────────────────────────────

it("daysRemainingInclusive cuenta días calendario inclusivos desde hoy hasta fechaFin", () => {
  assert.equal(daysRemainingInclusive("2026-12-20", new Date(2026, 11, 18)), 3);
  assert.equal(daysRemainingInclusive("2026-12-20", new Date(2026, 11, 18, 15, 30)), 3);
});

it("daysRemainingInclusive devuelve 1 si fechaFin es hoy y menos de 1 si ya pasó", () => {
  assert.equal(daysRemainingInclusive("2026-12-18", new Date(2026, 11, 18)), 1);
  assert.equal(daysRemainingInclusive("2026-12-18", new Date(2026, 11, 18, 23, 59)), 1);
  assert.ok(daysRemainingInclusive("2026-12-17", new Date(2026, 11, 18)) < 1);
});

// ── 2.7 Etiquetas de días restantes ─────────────────────────────

it("formatRemainingDays usa singular para 1 y plural para más de 1", () => {
  assert.equal(formatRemainingDays(3), "Quedan 3 días");
  assert.equal(formatRemainingDays(2), "Quedan 2 días");
  assert.equal(formatRemainingDays(1), "Queda 1 día");
});

it("formatRemainingDays devuelve Queda 1 día para 0 o negativos", () => {
  assert.equal(formatRemainingDays(0), "Queda 1 día");
  assert.equal(formatRemainingDays(-2), "Queda 1 día");
});

it("remainingDaysBadge con 3 días desde hoy devuelve Quedan 3 días", () => {
  assert.equal(remainingDaysBadge("2026-12-20", TODAY), "Quedan 3 días");
  assert.equal(remainingDaysBadge("2026-12-18", TODAY), "Queda 1 día");
});

it("remainingDaysBadge devuelve Sin fecha de fin si falta o es inválida", () => {
  assert.equal(remainingDaysBadge(undefined, TODAY), "Sin fecha de fin");
  assert.equal(remainingDaysBadge("", TODAY), "Sin fecha de fin");
  assert.equal(remainingDaysBadge("no-es-una-fecha", TODAY), "Sin fecha de fin");
});

it("una tarjeta activa sin fechaFin combina 17/12 → — con el pill Sin fecha de fin", () => {
  const sinFin = tratamiento({
    id: "REC-ABIERTO",
    fechaInicio: "2026-12-17",
    fechaFin: undefined,
  });

  const [card] = flattenTratamientos([sinFin], TODAY);

  assert.equal(card.estado, "activo");
  assert.equal(formatDateRange(card.fechaInicio, card.fechaFin), "17/12 → —");
  assert.equal(remainingDaysBadge(card.fechaFin, TODAY), "Sin fecha de fin");
});
