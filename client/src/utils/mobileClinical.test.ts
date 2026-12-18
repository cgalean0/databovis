import assert from "node:assert/strict";
import { it } from "node:test";
import type {
  ClinicalAnimalData,
  EvaluacionRecord,
  PesajeRecord,
  TratamientoRecord,
  VacunaRecord,
} from "../app/data/clinicalTypes.ts";
import type { Ternero } from "../types/ternero.ts";
import {
  buildMobileEvents,
  fmtEventDate,
  fmtFechaCorta,
  formatDayMonth,
  getActiveTratamiento,
  groupEventsByDay,
  isActiveTratamiento,
  parseFecha,
  startOfDay,
  type MobileEvent,
} from "./mobileClinical.ts";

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

/** Solo los campos que lee buildMobileEvents; el resto es irrelevante acá. */
function ternero(overrides: Partial<Ternero> = {}): Ternero {
  return { id: "T-1", peso: 40, ...overrides } as Ternero;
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

const vacuna: VacunaRecord = {
  id: "VAC-1",
  terneroId: "T-1",
  nombre: "Antiparasitaria",
  fecha: "2026-12-11",
  responsable: "Vet",
};

const pesaje: PesajeRecord = {
  id: "PES-1",
  terneroId: "T-1",
  fecha: "2026-12-13",
  peso: 48,
};

const evaluacion: EvaluacionRecord = {
  id: "EV-1",
  terneroId: "T-1",
  fecha: "2026-12-12T10:30:00",
  estadoGeneral: "Estable",
  colorMucosas: "Rosado",
  reflejoSuccion: "Normal",
};

it("parseFecha interpreta YYYY-MM-DD como medianoche local", () => {
  const d = parseFecha("2026-12-20");
  assert.deepEqual(
    [d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()],
    [2026, 11, 20, 0, 0],
  );
});

it("startOfDay devuelve una copia a medianoche local sin mutar la entrada", () => {
  const input = new Date(2026, 11, 18, 15, 30, 45, 123);
  const result = startOfDay(input);
  assert.notEqual(result, input);
  assert.deepEqual(
    [
      result.getFullYear(),
      result.getMonth(),
      result.getDate(),
      result.getHours(),
      result.getMinutes(),
      result.getSeconds(),
      result.getMilliseconds(),
    ],
    [2026, 11, 18, 0, 0, 0, 0],
  );
  assert.equal(input.getHours(), 15);
  assert.equal(input.getMinutes(), 30);
});

it("fmtFechaCorta y formatDayMonth formatean fechas locales con fallback", () => {
  assert.equal(fmtFechaCorta("2026-12-20"), "20/12/2026");
  assert.equal(fmtFechaCorta(undefined), "—");
  assert.equal(fmtFechaCorta(null), "—");
  assert.equal(fmtFechaCorta("no-es-una-fecha"), "—");
  assert.equal(formatDayMonth("2026-12-20"), "20/12");
  assert.equal(formatDayMonth("no-es-una-fecha"), "");
});

it("fmtEventDate muestra dd/mm para fechas sin hora y dd/mm · HH:mm con hora", () => {
  assert.equal(fmtEventDate("2026-12-20"), "20/12");
  assert.equal(fmtEventDate("2026-12-20T09:05:00"), "20/12 · 09:05");
  assert.equal(fmtEventDate("no-es-una-fecha"), "—");
});

it("isActiveTratamiento usa la fecha inyectada y respeta resultado Curado", () => {
  const today = new Date(2026, 11, 18, 15, 30);
  assert.equal(isActiveTratamiento(tratamiento({ fechaFin: "2026-12-18" }), today), true);
  assert.equal(isActiveTratamiento(tratamiento({ fechaFin: "2026-12-17" }), today), false);
  assert.equal(isActiveTratamiento(tratamiento({ fechaFin: undefined }), today), true);
  assert.equal(
    isActiveTratamiento(
      tratamiento({ fechaFin: "2099-12-31", resultado: "Curado" }),
      today,
    ),
    false,
  );
  const t = tratamiento({ fechaFin: "2026-12-20" });
  assert.equal(isActiveTratamiento(t, new Date(2026, 11, 18)), true);
  assert.equal(isActiveTratamiento(t, new Date(2026, 11, 20, 23, 59)), true);
  assert.equal(isActiveTratamiento(t, new Date(2026, 11, 21)), false);
});

it("getActiveTratamiento devuelve el vigente más reciente e ignora finalizados", () => {
  // Guards the filter(index) trap: a vencido record in index 0 must not turn
  // active because the array index leaks as `today`.
  const vencido = tratamiento({
    id: "REC-VENCIDO",
    fechaInicio: "2026-12-18",
    fechaFin: "2000-01-01",
  });
  const curado = tratamiento({
    id: "REC-CURADO",
    fechaInicio: "2026-12-17",
    fechaFin: "2099-12-31",
    resultado: "Curado",
  });
  const activoViejo = tratamiento({ id: "REC-ACTIVO-VIEJO", fechaInicio: "2026-12-10" });
  const activoNuevo = tratamiento({ id: "REC-ACTIVO-NUEVO", fechaInicio: "2026-12-16" });

  assert.equal(
    getActiveTratamiento([vencido, curado, activoViejo, activoNuevo])?.id,
    "REC-ACTIVO-NUEVO",
  );
  assert.equal(getActiveTratamiento([]), null);
  assert.equal(getActiveTratamiento([vencido, curado]), null);
});

it("buildMobileEvents ordena descendente, incluye ingreso y no muta data", () => {
  const terneroConIngreso = ternero({
    id: "T-7",
    fechaIngresoGuachera: "2026-12-10",
    peso: 40,
  });
  const data = dataVacia({
    terneroId: "T-7",
    tratamientos: [
      tratamiento({ id: "REC-1", terneroId: "T-7", fechaInicio: "2026-12-14" }),
    ],
    vacunas: [vacuna],
    pesajes: [pesaje],
    evaluaciones: [evaluacion],
  });
  const snapshot = structuredClone(data);
  const events = buildMobileEvents(data, terneroConIngreso);

  assert.deepEqual(data, snapshot);
  assert.deepEqual(
    events.map((e) => e.kind),
    ["tratamiento", "pesaje", "evaluacion", "vacuna", "ingreso"],
  );
  const ingreso = events.find((e) => e.kind === "ingreso");
  assert.ok(ingreso && ingreso.kind === "ingreso");
  assert.equal(ingreso.id, "ing-T-7");
  assert.equal(ingreso.fecha, "2026-12-10");
  assert.equal(ingreso.peso, 48);

  const soloIngreso = buildMobileEvents(dataVacia({ terneroId: "T-7" }), terneroConIngreso);
  assert.equal(soloIngreso.length, 1);
  assert.equal(soloIngreso[0].kind, "ingreso");
  assert.ok(soloIngreso[0].kind === "ingreso");
  assert.equal(soloIngreso[0].peso, 40);
});

it("groupEventsByDay agrupa por día, etiqueta y conserva el orden descendente", () => {
  const events: MobileEvent[] = [
    {
      kind: "tratamiento",
      id: "trat-2",
      fecha: "2026-12-18",
      record: tratamiento({ fechaInicio: "2026-12-18" }),
    },
    { kind: "vacuna", id: "vac-1", fecha: "2026-12-18", record: { ...vacuna, fecha: "2026-12-18" } },
    { kind: "pesaje", id: "pes-1", fecha: "2026-12-17T10:30:00", record: { ...pesaje, fecha: "2026-12-17" } },
  ];
  const groups = groupEventsByDay(events);

  assert.deepEqual(
    groups.map((g) => g.key),
    ["2026-12-18", "2026-12-17"],
  );
  // Verbatim groupEventsByDay labels come from fmtFechaCorta (dd/mm/yyyy).
  assert.deepEqual(
    groups.map((g) => g.label),
    ["18/12/2026", "17/12/2026"],
  );
  assert.deepEqual(
    groups.map((g) => g.events.map((e) => e.id)),
    [["trat-2", "vac-1"], ["pes-1"]],
  );
});
