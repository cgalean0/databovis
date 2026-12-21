import type {
  ClinicalAnimalData,
  PrioridadClinica,
  ProtocoloMedicamento,
  ResultadoTratamiento,
  TratamientoRecord,
  ViaMedicamento,
} from "../app/data/clinicalTypes.ts";
import { DEFAULT_CLINICAL_AREA, recordArea, type ClinicalArea } from "../app/data/clinicalAreas.ts";
import { normalizeFrequency, SINGLE_DOSE } from "../utils/treatmentFrequency.ts";
import { request } from "./calves.ts";

// ── Wire types (server module `treatments`, base /api/v1/treatments) ──

export interface TreatmentDoseJson {
  id: string;
  number: number;
  dueAt: string;
  givenAt: string | null;
  givenBy: string | null;
}

export interface TreatmentDrugJson {
  id: string;
  drug: string;
  dose: string;
  route: string;
  frequency: string;
  durationDays: number;
  doses: TreatmentDoseJson[];
}

export interface TreatmentJson {
  id: string;
  calfId: string;
  area: string;
  pathology: string | null;
  reason: string;
  priority: string | null;
  protocolId: string | null;
  startedAt: string;
  endedOn: string | null;
  result: string | null;
  notes: string | null;
  createdBy: string | null;
  legacyId: string | null;
  drugs: TreatmentDrugJson[];
}

export interface TreatmentDrugRequest {
  /** Present only when the drug already exists on the server (keeps its given doses). */
  id?: string;
  drug: string;
  dose: string;
  route: string;
  frequency: string;
  durationDays: number;
}

export interface CreateTreatmentRequest {
  calfId: string;
  area: ClinicalArea;
  pathology?: string;
  reason: string;
  priority?: PrioridadClinica;
  protocolId?: string;
  startedAt: string;
  notes?: string;
  drugs: TreatmentDrugRequest[];
  performedBy: string;
  legacyId?: string;
}

export interface UpdateTreatmentRequest {
  pathology?: string;
  reason: string;
  priority?: PrioridadClinica;
  endedOn?: string;
  result?: ResultadoTratamiento;
  notes?: string;
  drugs: TreatmentDrugRequest[];
  performedBy: string;
}

export interface ImportTreatmentItem extends CreateTreatmentRequest {
  result?: ResultadoTratamiento;
  endedOn?: string;
}

export interface ImportTreatmentsResult {
  imported: number;
  skipped: number;
}

// ── HTTP ──

export function listTreatmentsByCalf(calfId: string): Promise<TreatmentJson[]> {
  return request<TreatmentJson[]>(`/api/v1/treatments?calfId=${encodeURIComponent(calfId)}`);
}

export function listTreatmentsByArea(area: ClinicalArea): Promise<TreatmentJson[]> {
  return request<TreatmentJson[]>(`/api/v1/treatments?area=${encodeURIComponent(area)}`);
}

export function createTreatment(body: CreateTreatmentRequest): Promise<TreatmentJson> {
  return request<TreatmentJson>("/api/v1/treatments", { method: "POST", body: JSON.stringify(body) });
}

export function updateTreatment(id: string, body: UpdateTreatmentRequest): Promise<TreatmentJson> {
  return request<TreatmentJson>(`/api/v1/treatments/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function importTreatments(treatments: ImportTreatmentItem[]): Promise<ImportTreatmentsResult> {
  return request<ImportTreatmentsResult>("/api/v1/treatments/import", {
    method: "POST",
    body: JSON.stringify({ treatments }),
  });
}

// ── Date helpers (a treatment's end is a calendar day on the server) ──

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function localDateOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** yyyy-mm-dd (or any ISO instant) → the calendar day in local time. */
export function toLocalDate(value: string): string | undefined {
  if (DATE_ONLY.test(value)) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : localDateOf(date);
}

/** yyyy-mm-dd → ISO instant at local midnight, so the day never shifts with the time zone. */
export function localDateToIso(value: string): string {
  const date = parseLocalDate(value);
  return date ? date.toISOString() : value;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** A Date → "yyyy-mm-ddThh:mm:ss" in local time: the server stores the farm's local time without a zone. */
export function localDateTimeOf(date: Date): string {
  return `${localDateOf(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

/**
 * The start as the farm's local date-time. A date-only start means "now" when it is today,
 * otherwise that day at local midnight; an instant with a zone is converted to local time.
 */
export function startedAtOf(fechaInicio: string, now: Date = new Date()): string {
  if (DATE_ONLY.test(fechaInicio)) {
    return fechaInicio === localDateOf(now) ? localDateTimeOf(now) : `${fechaInicio}T00:00:00`;
  }
  if (LOCAL_DATE_TIME.test(fechaInicio)) return fechaInicio.length === 16 ? `${fechaInicio}:00` : fechaInicio;
  const date = new Date(fechaInicio);
  return Number.isNaN(date.getTime()) ? fechaInicio : localDateTimeOf(date);
}

/** Whole days between the start and the end, at least 1. */
export function daysBetween(fechaInicio: string, fechaFin?: string): number {
  if (!fechaFin) return 1;
  const start = parseLocalDate(toLocalDate(fechaInicio) ?? "");
  const end = parseLocalDate(toLocalDate(fechaFin) ?? "");
  if (!start || !end) return 1;
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS));
}

// ── Server treatment → clinical record ──

function drugToProtocolDrug(drug: TreatmentDrugJson): ProtocoloMedicamento {
  return {
    id: drug.id,
    medicamento: drug.drug,
    dosis: drug.dose,
    via: drug.route as ViaMedicamento,
    frecuencia: drug.frequency,
    duracionDias: drug.durationDays,
  };
}

/** One server treatment is one record; its drugs ride in `medicamentos` with their server ids. */
export function treatmentToRecord(treatment: TreatmentJson): TratamientoRecord {
  const medicamentos = treatment.drugs.map(drugToProtocolDrug);
  const first = treatment.drugs[0];
  return {
    id: treatment.id,
    area: treatment.area as ClinicalArea,
    terneroId: treatment.calfId,
    medicamento: treatment.drugs.map((d) => d.drug).join(", "),
    dosis: first?.dose ?? "",
    via: (first?.route ?? "IM") as ViaMedicamento,
    frecuencia: first?.frequency ?? "",
    fechaInicio: treatment.startedAt,
    ...(treatment.endedOn ? { fechaFin: localDateToIso(treatment.endedOn) } : {}),
    motivo: treatment.reason,
    responsable: treatment.createdBy ?? "",
    ...(treatment.result ? { resultado: treatment.result as ResultadoTratamiento } : {}),
    ...(treatment.notes ? { observaciones: treatment.notes } : {}),
    ...(treatment.pathology ? { patologia: treatment.pathology } : {}),
    ...(treatment.protocolId ? { protocoloId: treatment.protocolId } : {}),
    ...(treatment.priority ? { prioridad: treatment.priority as PrioridadClinica } : {}),
    medicamentos,
  };
}

// ── Clinical record → request bodies ──

interface DrugOptions {
  /** Drug ids that exist on the server; only those are sent as `id`. */
  knownDrugIds?: ReadonlySet<string>;
  /** Keep an unparsable or blank frequency as typed instead of failing later (legacy import). */
  lenient?: boolean;
}

function frequencyOf(value: string, lenient: boolean | undefined): string {
  const normalized = normalizeFrequency(value);
  return lenient && !normalized ? SINGLE_DOSE : normalized;
}

export function recordToDrugs(record: TratamientoRecord, options: DrugOptions = {}): TreatmentDrugRequest[] {
  const fallbackDays = daysBetween(record.fechaInicio, record.fechaFin);
  if (record.medicamentos && record.medicamentos.length > 0) {
    return record.medicamentos.map((m) => ({
      ...(options.knownDrugIds?.has(m.id) ? { id: m.id } : {}),
      drug: m.medicamento.trim(),
      dose: m.dosis.trim(),
      route: m.via,
      frequency: frequencyOf(m.frecuencia, options.lenient),
      durationDays: m.duracionDias && m.duracionDias >= 1 ? m.duracionDias : fallbackDays,
    }));
  }
  return [
    {
      drug: record.medicamento.trim(),
      dose: record.dosis.trim(),
      route: record.via,
      frequency: frequencyOf(record.frecuencia, options.lenient),
      durationDays: fallbackDays,
    },
  ];
}

function trimmed(value: string | undefined): string | undefined {
  const text = value?.trim();
  return text ? text : undefined;
}

export function recordToCreateRequest(
  record: TratamientoRecord,
  area: ClinicalArea = recordArea(record),
  now: Date = new Date()
): CreateTreatmentRequest {
  return {
    calfId: record.terneroId,
    area,
    ...(trimmed(record.patologia) ? { pathology: trimmed(record.patologia) } : {}),
    reason: record.motivo.trim(),
    ...(record.prioridad ? { priority: record.prioridad } : {}),
    ...(record.protocoloId ? { protocolId: record.protocoloId } : {}),
    startedAt: startedAtOf(record.fechaInicio, now),
    ...(trimmed(record.observaciones) ? { notes: trimmed(record.observaciones) } : {}),
    drugs: recordToDrugs(record),
    performedBy: record.responsable,
  };
}

export function recordToUpdateRequest(
  record: TratamientoRecord,
  knownDrugIds: ReadonlySet<string>
): UpdateTreatmentRequest {
  const endedOn = record.fechaFin ? toLocalDate(record.fechaFin) : undefined;
  return {
    ...(trimmed(record.patologia) ? { pathology: trimmed(record.patologia) } : {}),
    reason: record.motivo.trim(),
    ...(record.prioridad ? { priority: record.prioridad } : {}),
    ...(endedOn ? { endedOn } : {}),
    ...(record.resultado ? { result: record.resultado } : {}),
    ...(trimmed(record.observaciones) ? { notes: trimmed(record.observaciones) } : {}),
    drugs: recordToDrugs(record, { knownDrugIds }),
    performedBy: record.responsable,
  };
}

/** A treatment saved in the browser before the server owned them → one import item (idempotent by legacyId). */
export function legacyRecordToImportItem(record: TratamientoRecord, now: Date = new Date()): ImportTreatmentItem {
  const endedOn = record.fechaFin ? toLocalDate(record.fechaFin) : undefined;
  return {
    ...recordToCreateRequest(record, recordArea(record), now),
    drugs: recordToDrugs(record, { lenient: true }),
    legacyId: record.id,
    ...(record.resultado ? { result: record.resultado } : {}),
    ...(endedOn ? { endedOn } : {}),
  };
}

// ── One-time import selection ──

export interface LegacySelection {
  items: ImportTreatmentItem[];
  /** Ids of the local records those items came from. */
  ids: string[];
}

/** Local treatments of one area (untagged ones count as GUACHERA) that still have to be imported. */
export function selectLegacyTreatments(
  clinica: Record<string, ClinicalAnimalData>,
  area: ClinicalArea,
  now: Date = new Date()
): LegacySelection {
  const items: ImportTreatmentItem[] = [];
  const ids: string[] = [];
  for (const [terneroId, data] of Object.entries(clinica)) {
    for (const record of data.tratamientos) {
      if (recordArea(record) !== area) continue;
      items.push(legacyRecordToImportItem({ ...record, terneroId: record.terneroId || terneroId }, now));
      ids.push(record.id);
    }
  }
  return { items, ids };
}

/** The same map without the treatments of the given areas (after a successful import). */
export function withoutTreatmentsOfAreas(
  clinica: Record<string, ClinicalAnimalData>,
  areas: ReadonlySet<ClinicalArea>
): Record<string, ClinicalAnimalData> {
  const next: Record<string, ClinicalAnimalData> = {};
  for (const [terneroId, data] of Object.entries(clinica)) {
    next[terneroId] = {
      ...data,
      tratamientos: data.tratamientos.filter((t) => !areas.has(recordArea(t) ?? DEFAULT_CLINICAL_AREA)),
    };
  }
  return next;
}

/** Drops the browser treatments whose ids the server now holds as legacyId (the rest stay local). */
export function withoutTreatmentIds(
  clinica: Record<string, ClinicalAnimalData>,
  ids: ReadonlySet<string>
): Record<string, ClinicalAnimalData> {
  if (ids.size === 0) return clinica;
  const next: Record<string, ClinicalAnimalData> = {};
  for (const [terneroId, data] of Object.entries(clinica)) {
    next[terneroId] = { ...data, tratamientos: data.tratamientos.filter((t) => !ids.has(t.id)) };
  }
  return next;
}
