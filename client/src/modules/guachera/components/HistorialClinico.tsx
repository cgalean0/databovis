// ── Historial Clínico — Componente principal ────────────────────
// Animals come from the backend (props). The clinical detail starts empty for
// each calf and grows as events are registered.

import { useState, useMemo, useEffect } from "react";
import type { Ternero } from "@/types";
import type {
  ClinicalAnimalData,
  EventoTipo,
  EventoClinico,
  TratamientoRecord,
  VacunaRecord,
  PesajeRecord,
  EvaluacionRecord,
  TratamientoFormData,
  VacunaFormData,
  PesajeFormData,
  EvaluacionFormData,
} from "@/app/data/clinicalTypes";

// ── Helpers ─────────────────────────────────────────────────────

function fmt(iso: string): string {
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function fmtHora(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

function diasEntre(a: string, b: string): number {
  return Math.round(
    (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000
  );
}

function daysOld(fecha: string): number {
  return diasEntre(fecha, new Date().toISOString());
}

function gdp(pesajes: PesajeRecord[]): string {
  if (pesajes.length < 2) return "—";
  const first = pesajes[0];
  const last = pesajes[pesajes.length - 1];
  const days = diasEntre(first.fecha, last.fecha);
  if (days < 1) return "—";
  return ((last.peso - first.peso) / days).toFixed(0);
}

function obtenerEtapa(ternero: Ternero): string {
  const dias = daysOld(ternero.fechaNacimiento);
  if (dias <= 30) return "Lactación";
  if (dias <= 60) return "Destete";
  return "Post-destete";
}

function healthScore(evaluaciones: EvaluacionRecord[]): {
  label: string; color: string; bg: string; dot: string;
} {
  const latest = evaluaciones.length > 0
    ? evaluaciones.reduce((a, b) =>
        new Date(a.fecha) > new Date(b.fecha) ? a : b
      )
    : null;
  const estado = latest?.estadoGeneral ?? "Estable";
  switch (estado) {
    case "Estable":
      return { label: "Estable", color: "text-emerald-700", bg: "bg-emerald-50", dot: "bg-emerald-500" };
    case "Deprimido":
      return { label: "Deprimido", color: "text-amber-700", bg: "bg-amber-50", dot: "bg-amber-500" };
    case "Crítico":
      return { label: "Crítico", color: "text-red-700", bg: "bg-red-50", dot: "bg-red-500" };
  }
}

function getLatestPeso(pesajes: PesajeRecord[]): number | null {
  if (pesajes.length === 0) return null;
  return pesajes.reduce((a, b) =>
    new Date(a.fecha) > new Date(b.fecha) ? a : b
  ).peso;
}

// ── Timeline builder ────────────────────────────────────────────

function buildTimeline(
  animal: ClinicalAnimalData,
  ternero: Ternero,
  userNombre: string,
): EventoClinico[] {
  const events: EventoClinico[] = [];

  if (ternero.fechaIngresoGuachera) {
    const pesoIngreso = animal.pesajes[0]?.peso ?? ternero.peso;
    events.push({
      id: `ing-${ternero.id}`,
      terneroId: ternero.id,
      tipo: "ingreso",
      fecha: ternero.fechaIngresoGuachera,
      titulo: "Ingreso a Guachera",
      descripcion: `Peso: ${pesoIngreso} kg — Estado: ${ternero.estadoGeneral}`,
    });
  }

  for (const t of animal.tratamientos) {
    events.push({
      id: `trat-${t.id}`,
      terneroId: t.terneroId,
      tipo: "tratamiento",
      fecha: t.fechaInicio,
      titulo: `Tratamiento: ${t.medicamento}`,
      descripcion: `${t.dosis} · ${t.via} · ${t.frecuencia} · ${t.motivo}` +
        (t.resultado ? ` — ${t.resultado}` : " · En curso"),
    });
  }

  for (const v of animal.vacunas) {
    events.push({
      id: `vac-${v.id}`,
      terneroId: v.terneroId,
      tipo: "vacuna",
      fecha: v.fecha,
      titulo: `Vacuna: ${v.nombre}`,
      descripcion: `Lote: ${v.lote ?? "—"}${v.proximaDosis ? ` · Próxima: ${fmt(v.proximaDosis)}` : ""}`,
    });
  }

  for (const p of animal.pesajes) {
    events.push({
      id: `pes-${p.id}`,
      terneroId: p.terneroId,
      tipo: "pesaje",
      fecha: p.fecha,
      titulo: `Pesaje: ${p.peso} kg`,
      descripcion: `Registrado por ${p.responsable ?? userNombre}`,
    });
  }

  for (const e of animal.evaluaciones) {
    const temp = e.temperatura ? ` · Temp: ${e.temperatura}°C` : "";
    events.push({
      id: `eval-${e.id}`,
      terneroId: e.terneroId,
      tipo: "evaluacion",
      fecha: e.fecha,
      titulo: `Evaluación: ${e.estadoGeneral}`,
      descripcion:
        `Mucosas: ${e.colorMucosas} · Reflejo: ${e.reflejoSuccion}` +
        temp +
        (e.heces ? ` · Heces: ${e.heces}` : "") +
        (e.observaciones ? ` — ${e.observaciones}` : ""),
    });
  }

  events.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  return events;
}

// ── Mini-Form Initial Values ────────────────────────────────────

const BLANK_TRATAMIENTO: TratamientoFormData = {
  medicamento: "", dosis: "", via: "IM", frecuencia: "c/24h",
  fechaInicio: new Date().toISOString().slice(0, 10),
  fechaFin: "", motivo: "", observaciones: "",
};

const BLANK_VACUNA: VacunaFormData = {
  nombre: "", laboratorio: "", lote: "",
  fecha: new Date().toISOString().slice(0, 10),
  proximaDosis: "", observaciones: "",
};

const BLANK_PESAJE: PesajeFormData = {
  peso: "", fecha: new Date().toISOString().slice(0, 10),
};

const BLANK_EVALUACION: EvaluacionFormData = {
  estadoGeneral: "Estable", colorMucosas: "Rosado",
  reflejoSuccion: "Normal", temperatura: "",
  heces: "Normales", observaciones: "",
};

// ── Event Icons & Colors ────────────────────────────────────────

const EVENT_META: Record<EventoTipo, { icon: string; label: string; border: string; bg: string }> = {
  ingreso:      { icon: "🟢", label: "Ingreso",     border: "border-l-emerald-500", bg: "bg-emerald-50/30" },
  tratamiento:  { icon: "💊", label: "Tratamiento", border: "border-l-blue-500",    bg: "bg-blue-50/30" },
  vacuna:       { icon: "💉", label: "Vacuna",      border: "border-l-violet-500",  bg: "bg-violet-50/30" },
  pesaje:       { icon: "📊", label: "Pesaje",       border: "border-l-amber-500",   bg: "bg-amber-50/30" },
  evaluacion:   { icon: "⚕️", label: "Evaluación",  border: "border-l-rose-500",    bg: "bg-rose-50/30" },
  comportamiento: { icon: "🧠", label: "Comportamiento", border: "border-l-teal-500", bg: "bg-teal-50/30" },
};

// ── ID generator ────────────────────────────────────────────────

let _idCounter = 100;
function nextId(prefix = "EVT"): string {
  _idCounter++;
  return `${prefix}-${String(_idCounter).padStart(3, "0")}`;
}

// ══════════════════════════════════════════════════════════════════
//  SUB-COMPONENTS
// ══════════════════════════════════════════════════════════════════

function Modal({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-serif font-bold text-lg text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-all">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// ── Timeline — Grouped by time period ───────────────────────────

function groupByPeriod(events: EventoClinico[]): { label: string; events: EventoClinico[] }[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const thisWeek = new Date(today);
  thisWeek.setDate(thisWeek.getDate() - 6);
  const thisMonth = new Date(today);
  thisMonth.setDate(thisMonth.getDate() - 30);

  const groups: { label: string; events: EventoClinico[] }[] = [];

  const hoy = events.filter((e) => new Date(e.fecha) >= today);
  if (hoy.length) groups.push({ label: "Hoy", events: hoy });

  const ayer = events.filter((e) => {
    const d = new Date(e.fecha);
    return d >= yesterday && d < today;
  });
  if (ayer.length) groups.push({ label: "Ayer", events: ayer });

  const semana = events.filter((e) => {
    const d = new Date(e.fecha);
    return d >= thisWeek && d < yesterday;
  });
  if (semana.length) groups.push({ label: "Esta semana", events: semana });

  const mes = events.filter((e) => {
    const d = new Date(e.fecha);
    return d >= thisMonth && d < thisWeek;
  });
  if (mes.length) groups.push({ label: "Este mes", events: mes });

  const anterior = events.filter((e) => new Date(e.fecha) < thisMonth);
  if (anterior.length) groups.push({ label: "Anterior", events: anterior });

  return groups;
}

function TimelineItem({ evento }: { evento: EventoClinico }) {
  const [expanded, setExpanded] = useState(false);
  const meta = EVENT_META[evento.tipo];

  return (
    <div className="border-l-2 border-gray-100 hover:border-l-gray-300 transition-all">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2.5 px-4 py-2 text-left hover:bg-gray-50/50 transition-all rounded-r-lg"
      >
        <span className="text-sm flex-shrink-0 opacity-60">{meta.icon}</span>
        <span className="font-mono text-xs text-gray-400 flex-shrink-0 w-10">
          {new Date(evento.fecha).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}
        </span>
        <p className="flex-1 text-xs text-gray-600 truncate min-w-0 font-medium">{evento.titulo}</p>
        <svg
          className={`w-3 h-3 text-gray-300 flex-shrink-0 transition-transform duration-200 ${
            expanded ? "rotate-180" : ""
          }`}
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {expanded && (
        <div className="px-4 pb-2.5 pl-[66px]">
          <p className="text-sm text-gray-500 leading-relaxed">{evento.descripcion}</p>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════

interface HistorialClinicoProps {
  userNombre: string;
  userEmail: string;
  ingresadosTerneros?: Ternero[];
}

export default function HistorialClinico({ userNombre, userEmail, ingresadosTerneros }: HistorialClinicoProps) {
  // ── State ────────────────────────────────────────────────────
  const [clinica, setClinica] = useState<ClinicalAnimalData[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");

  // Real calves from the backend (App.tsx ingresados), dedup by ID.
  const animales = useMemo(() => {
    const seen = new Set<string>();
    return (ingresadosTerneros ?? []).filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });
  }, [ingresadosTerneros]);

  // Keep a valid selection: pick the first calf once the list is available or
  // when the current selection disappears after a refresh.
  useEffect(() => {
    if (animales.length > 0 && !animales.some((a) => a.id === selectedId)) {
      setSelectedId(animales[0].id);
    }
  }, [animales, selectedId]);
  const [search, setSearch] = useState("");

  // Modal & dropdown state
  const [showDropdown, setShowDropdown] = useState(false);
  const [showForm, setShowForm] = useState<EventoTipo | null>(null);
  const [showEvalRapida, setShowEvalRapida] = useState(false);

  // Form state
  const [tratForm, setTratForm] = useState<TratamientoFormData>(BLANK_TRATAMIENTO);
  const [vacForm, setVacForm] = useState<VacunaFormData>(BLANK_VACUNA);
  const [pesForm, setPesForm] = useState<PesajeFormData>(BLANK_PESAJE);
  const [evalForm, setEvalForm] = useState<EvaluacionFormData>(BLANK_EVALUACION);

  // ── Auto-init: ensure every animal has a ClinicalAnimalData entry ──
  useEffect(() => {
    setClinica((prev) => {
      const existingIds = new Set(prev.map((c) => c.terneroId));
      const missing = animales.filter((a) => !existingIds.has(a.id));
      if (missing.length === 0) return prev;
      const newEntries: ClinicalAnimalData[] = missing.map((a) => ({
        terneroId: a.id,
        tratamientos: [],
        vacunas: [],
        pesajes: [],
        evaluaciones: [],
        comportamientos: [],
        proximasAcciones: [],
      }));
      return [...prev, ...newEntries];
    });
  }, [animales]);

  // ── Derived state ────────────────────────────────────────────
  const terneroActual = animales.find((a) => a.id === selectedId);
  const dataActual = clinica.find((c) => c.terneroId === selectedId);
  const eventos = useMemo(() => {
    if (!dataActual || !terneroActual) return [];
    return buildTimeline(dataActual, terneroActual, userNombre);
  }, [dataActual, terneroActual, userNombre]);

  const filteredAnimales = animales.filter((a) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    // Buscar por caravana del ternero (cualquier parte)
    if (a.caravana && a.caravana.toLowerCase().includes(q)) return true;
    // Buscar por botón RFID
    if (a.botonIdentificatorio && a.botonIdentificatorio.toLowerCase().includes(q)) return true;
    return false;
  });

  // ── Helpers ──────────────────────────────────────────────────
  function getClinica(terneroId: string): ClinicalAnimalData {
    let c = clinica.find((c) => c.terneroId === terneroId);
    if (!c) {
      c = {
        terneroId,
        tratamientos: [],
        vacunas: [],
        pesajes: [],
        evaluaciones: [],
        comportamientos: [],
        proximasAcciones: [],
      };
      setClinica((prev) => [...prev, c!]);
    }
    return c;
  }

  function addTratamiento() {
    if (!tratForm.medicamento || !tratForm.dosis) return;
    const rec: TratamientoRecord = {
      id: nextId("TRT"),
      terneroId: selectedId,
      ...tratForm,
      fechaInicio: new Date(tratForm.fechaInicio).toISOString(),
      fechaFin: tratForm.fechaFin ? new Date(tratForm.fechaFin).toISOString() : undefined,
      responsable: userNombre,
      resultado: undefined,
    };
    setClinica((prev) =>
      prev.map((c) =>
        c.terneroId === selectedId
          ? { ...c, tratamientos: [...c.tratamientos, rec] }
          : c
      )
    );
    setTratForm(BLANK_TRATAMIENTO);
    setShowForm(null);
  }

  function addVacuna() {
    if (!vacForm.nombre) return;
    const rec: VacunaRecord = {
      id: nextId("VAC"),
      terneroId: selectedId,
      ...vacForm,
      laboratorio: vacForm.laboratorio || undefined,
      lote: vacForm.lote || undefined,
      fecha: new Date(vacForm.fecha).toISOString(),
      proximaDosis: vacForm.proximaDosis ? new Date(vacForm.proximaDosis).toISOString() : undefined,
      responsable: userNombre,
      observaciones: vacForm.observaciones || undefined,
    };
    setClinica((prev) =>
      prev.map((c) =>
        c.terneroId === selectedId
          ? { ...c, vacunas: [...c.vacunas, rec] }
          : c
      )
    );
    setVacForm(BLANK_VACUNA);
    setShowForm(null);
  }

  function addPesaje() {
    const peso = parseFloat(pesForm.peso);
    if (isNaN(peso) || peso <= 0) return;
    const rec: PesajeRecord = {
      id: nextId("PES"),
      terneroId: selectedId,
      fecha: new Date(pesForm.fecha).toISOString(),
      peso,
      responsable: userNombre,
    };
    setClinica((prev) =>
      prev.map((c) =>
        c.terneroId === selectedId
          ? { ...c, pesajes: [...c.pesajes, rec] }
          : c
      )
    );
    setPesForm(BLANK_PESAJE);
    setShowForm(null);
  }

  function addEvaluacion() {
    const rec: EvaluacionRecord = {
      id: nextId("EVL"),
      terneroId: selectedId,
      fecha: new Date().toISOString(),
      ...evalForm,
      temperatura: evalForm.temperatura ? parseFloat(evalForm.temperatura) : undefined,
      responsable: userNombre,
      observaciones: evalForm.observaciones || undefined,
    };
    setClinica((prev) =>
      prev.map((c) =>
        c.terneroId === selectedId
          ? { ...c, evaluaciones: [...c.evaluaciones, rec] }
          : c
      )
    );
    setEvalForm(BLANK_EVALUACION);
    setShowForm(null);
    setShowEvalRapida(false);
  }

  function addEvalRapida() {
    const rec: EvaluacionRecord = {
      id: nextId("EVL"),
      terneroId: selectedId,
      fecha: new Date().toISOString(),
      estadoGeneral: "Estable",
      colorMucosas: "Rosado",
      reflejoSuccion: "Normal",
      temperatura: undefined,
      heces: "Normales",
      responsable: userNombre,
      observaciones: "Evaluación rápida — sin novedades",
    };
    setClinica((prev) =>
      prev.map((c) =>
        c.terneroId === selectedId
          ? { ...c, evaluaciones: [...c.evaluaciones, rec] }
          : c
      )
    );
  }

  // ── Select input helper ────────────────────────────────
  function Sel({ value, onChange, options, label }: {
    value: string; onChange: (v: string) => void;
    options: { value: string; label: string }[];
    label?: string;
  }) {
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  }

  // ── Render forms ──────────────────────────────────────────────
  function renderForm() {
    switch (showForm) {
      case "tratamiento":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Medicamento *</label>
                <input value={tratForm.medicamento} onChange={(e) => setTratForm({ ...tratForm, medicamento: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="Ej: Enrofloxacina 10%" />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Dosis *</label>
                <input value={tratForm.dosis} onChange={(e) => setTratForm({ ...tratForm, dosis: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="Ej: 5 ml" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Vía</label>
                <Sel value={tratForm.via} onChange={(v) => setTratForm({ ...tratForm, via: v as any })}
                  options={[{ value: "IM", label: "IM — Intramuscular" }, { value: "IV", label: "IV — Intravenosa" }, { value: "SC", label: "SC — Subcutánea" }, { value: "Oral", label: "Oral" }, { value: "Tópico", label: "Tópico" }]} />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Frecuencia</label>
                <Sel value={tratForm.frecuencia} onChange={(v) => setTratForm({ ...tratForm, frecuencia: v })}
                  options={[{ value: "c/24h", label: "Cada 24h" }, { value: "c/12h", label: "Cada 12h" }, { value: "c/8h", label: "Cada 8h" }, { value: "c/48h", label: "Cada 48h" }, { value: "dosis única", label: "Dosis única" }]} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Fecha inicio</label>
                <input type="date" value={tratForm.fechaInicio} onChange={(e) => setTratForm({ ...tratForm, fechaInicio: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Fecha fin (opcional)</label>
                <input type="date" value={tratForm.fechaFin} onChange={(e) => setTratForm({ ...tratForm, fechaFin: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
              </div>
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Motivo / Diagnóstico</label>
              <input value={tratForm.motivo} onChange={(e) => setTratForm({ ...tratForm, motivo: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="Ej: Neumonía — fiebre 39.5°C" />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Observaciones</label>
              <textarea value={tratForm.observaciones} onChange={(e) => setTratForm({ ...tratForm, observaciones: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" rows={2} />
            </div>
            <button onClick={addTratamiento}
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold text-sm hover:bg-blue-700 active:scale-[0.99] transition-all">
              Registrar Tratamiento
            </button>
          </div>
        );
      case "vacuna":
        return (
          <div className="space-y-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Vacuna *</label>
              <input value={vacForm.nombre} onChange={(e) => setVacForm({ ...vacForm, nombre: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="Ej: Clostridial" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Laboratorio</label>
                <input value={vacForm.laboratorio} onChange={(e) => setVacForm({ ...vacForm, laboratorio: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="Ej: Biogénesis" />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Lote</label>
                <input value={vacForm.lote} onChange={(e) => setVacForm({ ...vacForm, lote: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="Ej: BIO-2215" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Fecha aplicación</label>
                <input type="date" value={vacForm.fecha} onChange={(e) => setVacForm({ ...vacForm, fecha: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Próxima dosis</label>
                <input type="date" value={vacForm.proximaDosis} onChange={(e) => setVacForm({ ...vacForm, proximaDosis: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
              </div>
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Observaciones</label>
              <textarea value={vacForm.observaciones} onChange={(e) => setVacForm({ ...vacForm, observaciones: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" rows={2} />
            </div>
            <button onClick={addVacuna}
              className="w-full py-3 bg-violet-600 text-white rounded-xl font-semibold text-sm hover:bg-violet-700 active:scale-[0.99] transition-all">
              Registrar Vacuna
            </button>
          </div>
        );
      case "pesaje":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Peso (kg) *</label>
                <input type="number" step="0.1" value={pesForm.peso} onChange={(e) => setPesForm({ ...pesForm, peso: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="Ej: 52.5" />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Fecha</label>
                <input type="date" value={pesForm.fecha} onChange={(e) => setPesForm({ ...pesForm, fecha: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
              </div>
            </div>
            <button onClick={addPesaje}
              className="w-full py-3 bg-amber-600 text-white rounded-xl font-semibold text-sm hover:bg-amber-700 active:scale-[0.99] transition-all">
              Registrar Pesaje
            </button>
          </div>
        );
      case "evaluacion":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Estado General</label>
                <Sel value={evalForm.estadoGeneral} onChange={(v) => setEvalForm({ ...evalForm, estadoGeneral: v as any })}
                  options={[{ value: "Estable", label: "🟢 Estable" }, { value: "Deprimido", label: "🟡 Deprimido" }, { value: "Crítico", label: "🔴 Crítico" }]} />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Color Mucosas</label>
                <Sel value={evalForm.colorMucosas} onChange={(v) => setEvalForm({ ...evalForm, colorMucosas: v as any })}
                  options={[{ value: "Rosado", label: "Rosado" }, { value: "Pálido", label: "Pálido" }, { value: "Cianótico", label: "Cianótico" }, { value: "Ictérico", label: "Ictérico" }]} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Reflejo Succión</label>
                <Sel value={evalForm.reflejoSuccion} onChange={(v) => setEvalForm({ ...evalForm, reflejoSuccion: v as any })}
                  options={[{ value: "Normal", label: "Normal" }, { value: "Débil", label: "Débil" }, { value: "Ausente", label: "Ausente" }]} />
              </div>
              <div>
                <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Temperatura (°C)</label>
                <input type="number" step="0.1" value={evalForm.temperatura} onChange={(e) => setEvalForm({ ...evalForm, temperatura: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" placeholder="38.5" />
              </div>
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Heces</label>
              <Sel value={evalForm.heces} onChange={(v) => setEvalForm({ ...evalForm, heces: v as any })}
                options={[{ value: "Normales", label: "Normales" }, { value: "Diarrea", label: "Diarrea" }, { value: "Estreñidas", label: "Estreñidas" }]} />
            </div>
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-gray-500 mb-1.5">Observaciones</label>
              <textarea value={evalForm.observaciones} onChange={(e) => setEvalForm({ ...evalForm, observaciones: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30" rows={2} />
            </div>
            <button onClick={addEvaluacion}
              className="w-full py-3 bg-rose-600 text-white rounded-xl font-semibold text-sm hover:bg-rose-700 active:scale-[0.99] transition-all">
              Registrar Evaluación
            </button>
          </div>
        );
      default:
        return null;
    }
  }

  // ── Empty state ──────────────────────────────────────────────
  if (animales.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-400"><path d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
        </div>
        <h2 className="font-serif text-xl text-gray-800 mb-1">No hay animales en guachera</h2>
        <p className="text-sm text-gray-500 max-w-xs">No hay animales ingresados en guachera para mostrar en el historial clínico.</p>
      </div>
    );
  }

  // ── Main render ──────────────────────────────────────────────
  return (
    <div className="flex flex-1 rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      {/* ── LEFT PANEL: Animal List ── */}
      <div className="w-64 flex-shrink-0 border-r border-gray-200 flex flex-col bg-gray-50/50 min-h-0">
        {/* Header — fixed at top */}
        <div className="px-4 py-3.5 border-b border-gray-200 bg-white flex-shrink-0">
          <div className="flex items-center justify-between mb-2.5">
            <p className="font-mono text-xs uppercase tracking-widest text-gray-500">Animales en Guachera</p>
            <span className="font-mono text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{animales.length}</span>
          </div>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" /></svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar animal..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
        </div>

        {/* Scrollable list — fills remaining space, scrolls when full */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {filteredAnimales.map((a) => {
            const c = clinica.find((cl) => cl.terneroId === a.id);
            const hs = healthScore(c?.evaluaciones ?? []);
            const peso = getLatestPeso(c?.pesajes ?? []);
            const isActive = a.id === selectedId;
            return (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className={`w-full text-left px-4 py-3 border-b border-gray-100 transition-all hover:bg-white ${
                  isActive ? "bg-white shadow-sm border-l-2 border-l-emerald-600" : ""
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${hs.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${isActive ? "text-gray-900" : "text-gray-700"}`}>{a.caravana || "—"}</p>
                    <p className="text-sm text-gray-400 font-mono truncate">{a.botonIdentificatorio + " · " + a.vacaMadre + " · " + (a.sexo === "M" ? "♂" : "♀")}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-mono text-gray-500">{daysOld(a.fechaNacimiento)}d</p>
                    {peso && <p className="text-xs font-mono text-gray-400">{peso}kg</p>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

      </div>

      {/* ── RIGHT PANEL: Clinical History ── */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {terneroActual && dataActual ? (
          <>
            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
                {/* ── Summary Card ── */}
                <SummaryCard
                  ternero={terneroActual}
                  data={dataActual}
                  userNombre={userNombre}
                  health={healthScore(dataActual.evaluaciones)}
                  etapa={obtenerEtapa(terneroActual)}
                  gdpValue={gdp(dataActual.pesajes)}
                  latestPeso={getLatestPeso(dataActual.pesajes)}
                />

                {/* ── Action Bar ── */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <button
                      onClick={() => setShowDropdown(!showDropdown)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-xs font-semibold hover:bg-blue-100 transition-all"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                      Agregar Evento
                    </button>
                    {showDropdown && (
                      <div className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-200 p-1.5 z-30 min-w-[180px]">
                        {([["tratamiento", "💊 Tratamiento"], ["vacuna", "💉 Vacuna"], ["pesaje", "📊 Pesaje"], ["evaluacion", "⚕️ Evaluación"]] as const).map(([key, label]) => (
                          <button
                            key={key}
                            onClick={() => { setShowForm(key); setShowDropdown(false); }}
                            className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 transition-all"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                    {/* Cerrar dropdown al hacer clic fuera */}
                    {showDropdown && (
                      <div className="fixed inset-0 z-20" onClick={() => setShowDropdown(false)} />
                    )}
                  </div>

                  <button
                    onClick={() => { addEvalRapida(); setShowEvalRapida(true); setTimeout(() => setShowEvalRapida(false), 2000); }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-semibold hover:bg-emerald-100 transition-all"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                    ✅ Sin Novedades
                  </button>
                  {showEvalRapida && (
                    <span className="text-xs font-mono text-emerald-600 animate-pulse">¡Registrado!</span>
                  )}
                </div>

                {/* ── Category Tabs ── */}
                <CategoryCards data={dataActual} userNombre={userNombre} />

                {/* ── Timeline ── */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <h3 className="font-serif font-bold text-gray-800">Línea de Tiempo</h3>
                    <span className="font-mono text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{eventos.length} eventos</span>
                  </div>
                  {eventos.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-8">Aún no hay eventos registrados. Agregá el primero.</p>
                  ) : (
                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden divide-y divide-gray-100">
                      {groupByPeriod(eventos).map((group) => (
                        <div key={group.label}>
                          <div className="sticky top-0 bg-white border-b-2 border-emerald-100 px-4 py-2.5 shadow-sm">
                            <span className="font-bold text-sm uppercase tracking-wider text-emerald-800">
                              {group.label}
                            </span>
                            <span className="ml-2 font-mono text-sm font-medium text-emerald-400">
                              {group.events.length} {group.events.length === 1 ? "evento" : "eventos"}
                            </span>
                          </div>
                          <div className="divide-y divide-gray-50">
                            {group.events.map((ev) => (
                              <TimelineItem key={ev.id} evento={ev} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Empty state */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-400"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
              </div>
              <p className="text-gray-500 text-sm">Seleccioná un animal de la lista</p>
              <p className="text-gray-400 text-xs mt-1">para ver su historial clínico completo</p>
            </div>
          </div>
        )}
      </div>

      {/* ── MODALS ── */}
      <Modal open={showForm !== null} onClose={() => setShowForm(null)} title="Registrar Evento Clínico">
        {showForm && renderForm()}
      </Modal>

    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
//  SUMMARY CARD
// ══════════════════════════════════════════════════════════════════

function SummaryCard({
  ternero, data, userNombre, health, etapa, gdpValue, latestPeso,
}: {
  ternero: Ternero;
  data: ClinicalAnimalData;
  userNombre: string;
  health: ReturnType<typeof healthScore>;
  etapa: string;
  gdpValue: string;
  latestPeso: number | null;
}) {
  const dias = daysOld(ternero.fechaNacimiento);
  const diasGuachera = ternero.fechaIngresoGuachera
    ? diasEntre(ternero.fechaIngresoGuachera, new Date().toISOString())
    : 0;

  return (
    <div className="bg-gradient-to-br from-emerald-50/80 to-white border border-emerald-100 rounded-2xl overflow-hidden">
      <div className="p-3.5">
        {/* Top row */}
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2.5">
            <h2 className="font-serif font-bold text-xl text-gray-900">{ternero.caravana || "—"}</h2>
            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold font-mono ${health.bg} ${health.color}`}>
              {health.label}
            </span>
            <span className="text-xs text-gray-400 hidden sm:inline">
              {(ternero.botonIdentificatorio || "—") + " · " + (ternero.sexo === "M" ? "♂" : "♀") + " · " + ternero.vacaMadre}
            </span>
          </div>
          <span className="font-mono text-[11px] text-gray-400 bg-white/80 px-2 py-0.5 rounded-full border border-emerald-200">
            {etapa}
          </span>
        </div>

        {/* Stats row — compact horizontal */}
        <div className="flex items-center gap-3">
          <CompactStat label="Edad" value={`${dias}d`} />
          <span className="w-px h-5 bg-emerald-200/50" />
          <CompactStat label="Peso" value={latestPeso ? `${latestPeso} kg` : "—"} />
          <span className="w-px h-5 bg-emerald-200/50" />
          <CompactStat label="GDP" value={`${gdpValue} g/d`} />
          <span className="w-px h-5 bg-emerald-200/50" />
          <CompactStat label="Guachera" value={`${diasGuachera}d`} />
          <div className="flex-1" />
          <MiniStat icon="💊" count={data.tratamientos.length} />
          <MiniStat icon="💉" count={data.vacunas.length} />
          <MiniStat icon="📊" count={data.pesajes.length} />
          <MiniStat icon="⚕️" count={data.evaluaciones.length} />
        </div>
      </div>
    </div>
  );
}

function CompactStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <p className="font-mono text-[11px] uppercase tracking-widest text-gray-400">{label}:</p>
      <p className="font-mono text-sm font-bold text-gray-800">{value}</p>
    </div>
  );
}

function MiniStat({ icon, count }: { icon: string; count: number }) {
  return (
    <span className="text-xs text-gray-400">{icon} {count}</span>
  );
}

// ══════════════════════════════════════════════════════════════════
//  CATEGORY CARDS (Tratamientos, Vacunas, Pesajes)
// ══════════════════════════════════════════════════════════════════

function CategoryCards({
  data, userNombre,
}: {
  data: ClinicalAnimalData;
  userNombre: string;
}) {
  const [tab, setTab] = useState<"tratamientos" | "vacunas" | "pesajes">("tratamientos");

  const tabs = [
    { id: "tratamientos" as const, label: "Tratamientos", icon: "💊", count: data.tratamientos.length },
    { id: "vacunas" as const, label: "Vacunas", icon: "💉", count: data.vacunas.length },
    { id: "pesajes" as const, label: "Pesajes", icon: "📊", count: data.pesajes.length },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-gray-50/50">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold transition-all ${
              tab === t.id
                ? "text-gray-800 bg-white border-b-2 border-emerald-500"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
            <span className="font-mono text-xs text-gray-400">({t.count})</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-5">
        {tab === "tratamientos" && (
          data.tratamientos.length === 0
            ? <EmptyCat label="No hay tratamientos registrados" />
            : <div className="space-y-3">
                {data.tratamientos.map((t) => (
                  <div key={t.id} className="bg-blue-50/60 rounded-xl p-4 border border-blue-100">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold text-sm text-gray-800">{t.medicamento}</p>
                        <p className="font-mono text-sm text-gray-500">{t.dosis} · {t.via} · {t.frecuencia}</p>
                      </div>
                      {t.resultado && (
                        <span className={`text-xs font-semibold font-mono px-2 py-0.5 rounded-full ${
                          t.resultado === "Curado" ? "bg-emerald-100 text-emerald-700" :
                          t.resultado === "Mejorando" ? "bg-blue-100 text-blue-700" :
                          "bg-amber-100 text-amber-700"
                        }`}>{t.resultado}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span>📅 {fmt(t.fechaInicio)}{t.fechaFin ? ` → ${fmt(t.fechaFin)}` : " → En curso"}</span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1.5">
                      <span className="text-gray-400">Motivo:</span> {t.motivo}
                    </p>
                    {t.observaciones && (
                      <p className="text-sm text-gray-400 mt-1 italic">{t.observaciones}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-2 font-mono">Responsable: {t.responsable}</p>
                  </div>
                ))}
              </div>
        )}

        {tab === "vacunas" && (
          data.vacunas.length === 0
            ? <EmptyCat label="No hay vacunas registradas" />
            : <div className="space-y-3">
                {data.vacunas.map((v) => (
                  <div key={v.id} className="bg-violet-50/60 rounded-xl p-4 border border-violet-100">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold text-sm text-gray-800">{v.nombre}</p>
                        <p className="font-mono text-sm text-gray-500">{v.laboratorio ? `${v.laboratorio} · Lote: ${v.lote ?? "—"}` : `Lote: ${v.lote ?? "—"}`}</p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      <p>📅 Aplicación: {fmt(v.fecha)}</p>
                      {v.proximaDosis && <p>⏳ Próxima dosis: {fmt(v.proximaDosis)}</p>}
                    </div>
                    {v.observaciones && (
                      <p className="text-sm text-gray-400 mt-1.5 italic">{v.observaciones}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-2 font-mono">Responsable: {v.responsable}</p>
                  </div>
                ))}
              </div>
        )}

        {tab === "pesajes" && (
          data.pesajes.length === 0
            ? <EmptyCat label="No hay pesajes registrados" />
            : <div className="space-y-2">
                {data.pesajes.map((p, i) => {
                  const diff = i > 0 ? p.peso - data.pesajes[i - 1].peso : null;
                  const days = i > 0 ? diasEntre(data.pesajes[i - 1].fecha, p.fecha) : null;
                  return (
                    <div key={p.id} className="flex items-center justify-between py-2.5 px-3.5 rounded-xl hover:bg-amber-50/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-mono font-semibold text-gray-800 w-16">{p.peso} kg</span>
                        <span className="text-sm text-gray-400">{fmt(p.fecha)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        {diff !== null && (
                          <span className={diff >= 0 ? "text-emerald-600" : "text-red-600"}>
                            {diff >= 0 ? "↑" : "↓"} {Math.abs(diff).toFixed(1)} kg
                            {days ? ` (${(diff / days * 1000).toFixed(0)} g/día)` : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {/* Weight evolution mini-chart */}
                {data.pesajes.length >= 2 && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="font-mono text-xs uppercase tracking-widest text-gray-500 mb-3">
                      📈 Evolución de peso
                    </p>
                    <div className="flex items-end gap-2 h-32">
                      {data.pesajes.map((p, i) => {
                        const pesos = data.pesajes.map((pp) => pp.peso);
                        const minPeso = Math.min(...pesos);
                        const maxPeso = Math.max(...pesos);
                        const range = maxPeso - minPeso || 1;
                        // Amplifica diferencias: mapea min→15%, max→95%
                        const heightPct = ((p.peso - minPeso) / range) * 80 + 15;
                        const gdpActual =
                          i > 0
                            ? ((p.peso - data.pesajes[i - 1].peso) /
                                diasEntre(data.pesajes[i - 1].fecha, p.fecha) *
                                1000).toFixed(0)
                            : null;
                        return (
                          <div key={p.id} className="flex-1 flex flex-col items-center gap-1.5 group">
                            {/* GDP tooltip on hover */}
                            {gdpActual && (
                              <span className="text-[10px] font-mono text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                +{gdpActual} g/día
                              </span>
                            )}
                            <span className="text-xs font-mono font-semibold text-gray-700">{p.peso}</span>
                            <div
                              className="w-full rounded-lg bg-gradient-to-t from-emerald-500 to-emerald-300 transition-all hover:from-emerald-600 cursor-default relative overflow-hidden"
                              style={{ height: `${heightPct}%`, minHeight: "12px" }}
                            >
                              {/* Subtle shine effect */}
                              <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
                            </div>
                            <span className="text-[10px] font-mono text-gray-400">
                              {fmt(p.fecha).slice(0, 5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {/* Summary line */}
                    <div className="mt-3 flex items-center gap-3 text-xs font-mono text-gray-500">
                      <span>Inicial: <strong className="text-gray-700">{data.pesajes[0].peso} kg</strong></span>
                      <span>Actual: <strong className="text-gray-700">{data.pesajes[data.pesajes.length - 1].peso} kg</strong></span>
                      <span>Total: <strong className="text-emerald-600">+{(data.pesajes[data.pesajes.length - 1].peso - data.pesajes[0].peso).toFixed(1)} kg</strong></span>
                    </div>
                  </div>
                )}
              </div>
        )}
      </div>
    </div>
  );
}

function EmptyCat({ label }: { label: string }) {
  return (
    <p className="text-sm text-gray-400 text-center py-8">{label}</p>
  );
}
