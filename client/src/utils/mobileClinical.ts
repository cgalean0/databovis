// ── Mobile clinical date & event helpers ────────────────────────
// Shared pure helpers lifted out of MobileAnimalDetail so the mobile
// detail, the all-events screen and the treatment cards use one date
// authority. Bodies keep their original semantics.

import type {
  ClinicalAnimalData,
  EvaluacionRecord,
  PesajeRecord,
  TratamientoRecord,
  VacunaRecord,
} from "../app/data/clinicalTypes.ts";
import type { Ternero } from "../types/ternero.ts";

// ── Date helpers ────────────────────────────────────────────────

/** Date-only strings (YYYY-MM-DD) parse as UTC midnight; keep them local. */
export function parseFecha(fecha: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ? new Date(`${fecha}T00:00:00`)
    : new Date(fecha);
}

/** Local midnight copy of `d`; never mutates the input. */
export function startOfDay(d: Date): Date {
  const copy = new Date(d.getTime());
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function fmtFechaCorta(fecha?: string | null): string {
  if (!fecha) return "—";
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export function fmtEventDate(fecha: string): string {
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return `${dd}/${mm}`;
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} · ${hh}:${mi}`;
}

export function formatDayMonth(fecha: string): string {
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

// ── Active treatment ────────────────────────────────────────────

/** Tratamiento vigente: sin resultado "Curado" y con fechaFin ausente o no vencida. */
export function isActiveTratamiento(
  t: TratamientoRecord,
  today: Date = new Date(),
): boolean {
  if (t.resultado === "Curado") return false;
  if (!t.fechaFin) return true;
  return parseFecha(t.fechaFin).getTime() >= startOfDay(today).getTime();
}

export function getActiveTratamiento(
  tratamientos: TratamientoRecord[],
): TratamientoRecord | null {
  const vigentes = tratamientos.filter((t) => isActiveTratamiento(t));
  if (vigentes.length === 0) return null;
  return vigentes.reduce((a, b) =>
    parseFecha(a.fechaInicio) > parseFecha(b.fechaInicio) ? a : b
  );
}

// ── Event projection ────────────────────────────────────────────

export type MobileEvent =
  | { kind: "evaluacion"; id: string; fecha: string; record: EvaluacionRecord }
  | { kind: "tratamiento"; id: string; fecha: string; record: TratamientoRecord }
  | { kind: "vacuna"; id: string; fecha: string; record: VacunaRecord }
  | { kind: "pesaje"; id: string; fecha: string; record: PesajeRecord }
  | { kind: "ingreso"; id: string; fecha: string; peso: number };

export function buildMobileEvents(
  data: ClinicalAnimalData,
  ternero: Ternero,
): MobileEvent[] {
  const events: MobileEvent[] = [];
  if (ternero.fechaIngresoGuachera) {
    events.push({
      kind: "ingreso",
      id: `ing-${ternero.id}`,
      fecha: ternero.fechaIngresoGuachera,
      peso: data.pesajes[0]?.peso ?? ternero.peso,
    });
  }
  for (const t of data.tratamientos) {
    events.push({ kind: "tratamiento", id: `trat-${t.id}`, fecha: t.fechaInicio, record: t });
  }
  for (const v of data.vacunas) {
    events.push({ kind: "vacuna", id: `vac-${v.id}`, fecha: v.fecha, record: v });
  }
  for (const p of data.pesajes) {
    events.push({ kind: "pesaje", id: `pes-${p.id}`, fecha: p.fecha, record: p });
  }
  for (const e of data.evaluaciones) {
    events.push({ kind: "evaluacion", id: `eval-${e.id}`, fecha: e.fecha, record: e });
  }
  return events.sort((a, b) => {
    const ta = parseFecha(a.fecha).getTime();
    const tb = parseFecha(b.fecha).getTime();
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
}

export function groupEventsByDay(events: MobileEvent[]) {
  const groups: { key: string; label: string; events: MobileEvent[] }[] = [];
  for (const ev of events) {
    const d = parseFecha(ev.fecha);
    const key = Number.isNaN(d.getTime())
      ? "—"
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.events.push(ev);
    else
      groups.push({
        key,
        label: Number.isNaN(d.getTime()) ? "—" : fmtFechaCorta(ev.fecha),
        events: [ev],
      });
  }
  return groups;
}
