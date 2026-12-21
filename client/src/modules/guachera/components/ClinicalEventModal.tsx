import { useEffect, useRef, useState } from "react";
import { CheckSquare, Square } from "lucide-react";
import type {
  EvaluacionFormData,
  EvaluacionRecord,
  EventoTipo,
  PesajeFormData,
  PesajeRecord,
  PrioridadClinica,
  ProtocoloSanitario,
  ResultadoTratamiento,
  TratamientoFormData,
  TratamientoRecord,
  VacunaFormData,
  VacunaRecord,
  ViaMedicamento,
} from "../../../app/data/clinicalTypes";
import { nextClinicalId } from "../../../hooks/useClinicalLocalStore";
import { daysBetween } from "../../../api/treatments";
import {
  frequencyOptions,
  normalizeFrequency,
  validateDurationDays,
  validateFrequency,
} from "../../../utils/treatmentFrequency";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../app/components/ui/dialog";

export type ClinicalEditTarget =
  | { kind: "tratamiento"; record: TratamientoRecord }
  | { kind: "vacuna"; record: VacunaRecord }
  | { kind: "pesaje"; record: PesajeRecord }
  | { kind: "evaluacion"; record: EvaluacionRecord };

interface ClinicalEventModalProps {
  open: boolean;
  mode: EventoTipo | null;
  editTarget: ClinicalEditTarget | null;
  terneroId: string;
  userNombre: string;
  protocolos: ProtocoloSanitario[];
  onClose: () => void;
  /** Treatments are saved on the server: reject with its message to keep the modal open and show it. */
  onAddTratamientos: (records: TratamientoRecord[]) => void | Promise<void>;
  onUpdateTratamiento: (record: TratamientoRecord) => void | Promise<void>;
  onAddVacuna: (record: VacunaRecord) => void;
  onUpdateVacuna: (record: VacunaRecord) => void;
  onAddPesaje: (record: PesajeRecord) => void;
  onUpdatePesaje: (record: PesajeRecord) => void;
  onAddEvaluacion: (record: EvaluacionRecord) => void;
  onUpdateEvaluacion: (record: EvaluacionRecord) => void;
}

interface ProtocolMedDraft {
  id: string;
  included: boolean;
  medicamento: string;
  dosis: string;
  via: ViaMedicamento;
  frecuencia: string;
  duracionDias?: number;
  observaciones?: string;
}

function padDatePart(value: number): string {
  return String(value).padStart(2, "0");
}

function formatLocalDateInput(d: Date): string {
  return `${d.getFullYear()}-${padDatePart(d.getMonth() + 1)}-${padDatePart(d.getDate())}`;
}

function parseLocalDateInput(value: string): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function todayIsoDate(): string {
  return formatLocalDateInput(new Date());
}

function addDaysIsoDate(baseDate: string, days?: number): string {
  if (!days || days < 1) return "";
  const d = parseLocalDateInput(baseDate);
  if (!d) return "";
  d.setDate(d.getDate() + days);
  return formatLocalDateInput(d);
}

function toDateInput(iso?: string): string {
  if (!iso) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : formatLocalDateInput(d);
}

function parseDateInput(value: string): string | null {
  const d = parseLocalDateInput(value);
  return d ? d.toISOString() : null;
}

function nowTimeInput(): string {
  const now = new Date();
  return `${padDatePart(now.getHours())}:${padDatePart(now.getMinutes())}`;
}

function toTimeInput(iso?: string): string {
  if (!iso || /^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : `${padDatePart(d.getHours())}:${padDatePart(d.getMinutes())}`;
}

// Combines a local date input (YYYY-MM-DD) and a time input (HH:MM) into an ISO timestamp.
// Returns null when either part is missing or invalid.
function combineDateTimeIso(
  dateInput: string,
  timeInput: string
): string | null {
  const d = parseLocalDateInput(dateInput);
  const match = /^(\d{2}):(\d{2})$/.exec(timeInput);
  if (!d || !match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export default function ClinicalEventModal({
  open,
  mode,
  editTarget,
  terneroId,
  userNombre,
  protocolos,
  onClose,
  onAddTratamientos,
  onUpdateTratamiento,
  onAddVacuna,
  onUpdateVacuna,
  onAddPesaje,
  onUpdatePesaje,
  onAddEvaluacion,
  onUpdateEvaluacion,
}: ClinicalEventModalProps) {
  const openerRef = useRef<HTMLElement | null>(null);
  const [tratMode, setTratMode] = useState<"protocolo" | "individual">("protocolo");
  const [selectedProtocoloId, setSelectedProtocoloId] = useState<string>("");
  const [protocolMeds, setProtocolMeds] = useState<ProtocolMedDraft[]>([]);
  const [protocolFechaInicio, setProtocolFechaInicio] = useState(todayIsoDate());
  const [protocolHoraInicio, setProtocolHoraInicio] = useState(nowTimeInput());
  const [protocolMotivo, setProtocolMotivo] = useState("");
  const [protocolPrioridad, setProtocolPrioridad] = useState<PrioridadClinica>("ALTA");
  const [protocolObs, setProtocolObs] = useState("");

  const [tratForm, setTratForm] = useState<TratamientoFormData>({
    medicamento: "",
    dosis: "",
    via: "IM",
    frecuencia: "c/24h",
    fechaInicio: todayIsoDate(),
    horaInicio: nowTimeInput(),
    duracionDias: "",
    motivo: "",
    resultado: "",
    observaciones: "",
    prioridad: "MEDIA",
  });

  const [vacForm, setVacForm] = useState<VacunaFormData>({
    nombre: "",
    laboratorio: "",
    lote: "",
    fecha: todayIsoDate(),
    proximaDosis: "",
    observaciones: "",
  });

  const [pesForm, setPesForm] = useState<PesajeFormData>({
    peso: "",
    fecha: todayIsoDate(),
  });

  const [evalForm, setEvalForm] = useState<EvaluacionFormData>({
    estadoGeneral: "Estable",
    colorMucosas: "Rosado",
    reflejoSuccion: "Normal",
    temperatura: "",
    heces: "Normales",
    observaciones: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function loadProtocolDraft(prot: ProtocoloSanitario | undefined) {
    if (!prot) {
      setProtocolMeds([]);
      return;
    }
    setSelectedProtocoloId(prot.id);
    setProtocolPrioridad(prot.prioridadDefault);
    setProtocolMotivo(prot.patologia);
    setProtocolObs(prot.observaciones ?? "");
    setProtocolMeds(
      prot.medicamentos.map((m) => ({
        id: m.id,
        included: true,
        medicamento: m.medicamento,
        dosis: m.dosis,
        via: m.via,
        frecuencia: m.frecuencia,
        duracionDias: m.duracionDias,
        observaciones: m.observaciones,
      }))
    );
  }

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (editTarget) {
      if (editTarget.kind === "tratamiento") {
        const r = editTarget.record;
        setTratMode("individual");
        setTratForm({
          medicamento: r.medicamento,
          dosis: r.dosis,
          via: r.via,
          frecuencia: normalizeFrequency(r.frecuencia),
          fechaInicio: toDateInput(r.fechaInicio) || todayIsoDate(),
          horaInicio: toTimeInput(r.fechaInicio) || "00:00",
          duracionDias: String(r.medicamentos?.[0]?.duracionDias ?? daysBetween(r.fechaInicio, r.fechaFin)),
          motivo: r.motivo,
          resultado: r.resultado ?? "",
          observaciones: r.observaciones ?? "",
          prioridad: r.prioridad ?? "MEDIA",
        });
      } else if (editTarget.kind === "vacuna") {
        const r = editTarget.record;
        setVacForm({
          nombre: r.nombre,
          laboratorio: r.laboratorio ?? "",
          lote: r.lote ?? "",
          fecha: toDateInput(r.fecha) || todayIsoDate(),
          proximaDosis: toDateInput(r.proximaDosis),
          observaciones: r.observaciones ?? "",
        });
      } else if (editTarget.kind === "pesaje") {
        const r = editTarget.record;
        setPesForm({
          peso: String(r.peso),
          fecha: toDateInput(r.fecha) || todayIsoDate(),
        });
      } else if (editTarget.kind === "evaluacion") {
        const r = editTarget.record;
        setEvalForm({
          estadoGeneral: r.estadoGeneral,
          colorMucosas: r.colorMucosas,
          reflejoSuccion: r.reflejoSuccion,
          temperatura: r.temperatura != null ? String(r.temperatura) : "",
          heces: r.heces ?? "Normales",
          observaciones: r.observaciones ?? "",
        });
      }
      return;
    }

    // Create mode resets
    setProtocolFechaInicio(todayIsoDate());
    setProtocolHoraInicio(nowTimeInput());
    if (protocolos.length > 0) {
      setTratMode("protocolo");
      loadProtocolDraft(protocolos[0]);
    } else {
      setTratMode("individual");
      setSelectedProtocoloId("");
      setProtocolMeds([]);
    }
    setTratForm({
      medicamento: "",
      dosis: "",
      via: "IM",
      frecuencia: "c/24h",
      fechaInicio: todayIsoDate(),
      horaInicio: nowTimeInput(),
      duracionDias: "",
      motivo: "",
      resultado: "",
      observaciones: "",
      prioridad: "MEDIA",
    });
    setVacForm({
      nombre: "",
      laboratorio: "",
      lote: "",
      fecha: todayIsoDate(),
      proximaDosis: "",
      observaciones: "",
    });
    setPesForm({ peso: "", fecha: todayIsoDate() });
    setEvalForm({
      estadoGeneral: "Estable",
      colorMucosas: "Rosado",
      reflejoSuccion: "Normal",
      temperatura: "",
      heces: "Normales",
      observaciones: "",
    });
  }, [open, mode, editTarget, protocolos]);

  if (!open) return null;

  const activeKind: EventoTipo | null = editTarget ? editTarget.kind : mode;
  if (!activeKind) return null;

  const title = editTarget ? "Editar Registro Clínico" : "Registrar Evento Clínico";

  function handleSelectProtocolo(protId: string) {
    const found = protocolos.find((p) => p.id === protId);
    loadProtocolDraft(found);
  }

  // Saves through the store (server) and closes only when it worked; otherwise shows the server's message.
  async function persist(save: () => void | Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await save();
      onClose();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "No se pudo guardar el tratamiento.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTratamiento(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!editTarget && tratMode === "protocolo") {
      const prot = protocolos.find((p) => p.id === selectedProtocoloId);
      if (!prot) {
        setError("Seleccioná una patología con protocolo configurado.");
        return;
      }
      const chosen = protocolMeds.filter(
        (m) => m.included && m.medicamento.trim() && m.dosis.trim()
      );
      if (chosen.length === 0) {
        setError("Incluí al menos un medicamento del protocolo para registrar.");
        return;
      }
      const startIso = combineDateTimeIso(protocolFechaInicio, protocolHoraInicio);
      if (!startIso) {
        setError("Ingresá una fecha y una hora de inicio válidas.");
        return;
      }
      const maxDias = chosen.reduce(
        (max, m) => Math.max(max, m.duracionDias ?? 0),
        0,
      );
      const endDate = addDaysIsoDate(protocolFechaInicio, maxDias);
      const first = chosen[0];
      const record: TratamientoRecord = {
        id: nextClinicalId("TRT"),
        terneroId,
        medicamento: chosen.map((m) => m.medicamento.trim()).join(", "),
        dosis: first.dosis.trim(),
        via: first.via,
        frecuencia: first.frecuencia,
        fechaInicio: startIso,
        fechaFin: endDate ? parseDateInput(endDate) ?? undefined : undefined,
        motivo: protocolMotivo.trim() || prot.patologia,
        responsable: userNombre,
        observaciones: protocolObs.trim() || undefined,
        patologia: prot.patologia,
        protocoloId: prot.id,
        prioridad: protocolPrioridad,
        medicamentos: chosen.map((m) => ({
          id: m.id,
          medicamento: m.medicamento.trim(),
          dosis: m.dosis.trim(),
          via: m.via,
          frecuencia: m.frecuencia,
          duracionDias: m.duracionDias,
          observaciones: m.observaciones,
        })),
      };
      await persist(() => onAddTratamientos([record]));
      return;
    }

    if (!tratForm.medicamento.trim() || !tratForm.dosis.trim()) {
      setError("Medicamento y dosis son obligatorios.");
      return;
    }
    const startIso = combineDateTimeIso(tratForm.fechaInicio, tratForm.horaInicio);
    if (!startIso) {
      setError("Ingresá una fecha y una hora de inicio válidas.");
      return;
    }
    const frequencyError = validateFrequency(tratForm.frecuencia);
    if (frequencyError) {
      setError(frequencyError);
      return;
    }
    const durationDays = tratForm.duracionDias.trim() === "" ? Number.NaN : Number(tratForm.duracionDias);
    const durationError = validateDurationDays(durationDays);
    if (durationError) {
      setError(durationError);
      return;
    }

    const prev = editTarget?.kind === "tratamiento" ? editTarget.record : undefined;
    const frecuencia = normalizeFrequency(tratForm.frecuencia);
    // A protocol treatment with several drugs keeps them while the shown drug is untouched; a single
    // drug always takes the duration typed here and keeps its server id (so its given doses stay).
    const keepProtocolDrugs =
      (prev?.medicamentos?.length ?? 0) > 1 &&
      prev?.medicamento === tratForm.medicamento.trim() &&
      prev.dosis === tratForm.dosis.trim() &&
      prev.via === tratForm.via &&
      normalizeFrequency(prev.frecuencia) === frecuencia;
    const singleDrug = {
      id: prev?.medicamentos?.length === 1 ? prev.medicamentos[0].id : nextClinicalId("PMED"),
      medicamento: tratForm.medicamento.trim(),
      dosis: tratForm.dosis.trim(),
      via: tratForm.via,
      frecuencia,
      duracionDias: durationDays,
    };

    const base: TratamientoRecord = {
      id: editTarget?.kind === "tratamiento" ? editTarget.record.id : nextClinicalId("TRT"),
      terneroId,
      medicamento: tratForm.medicamento.trim(),
      dosis: tratForm.dosis.trim(),
      via: tratForm.via,
      frecuencia,
      fechaInicio: startIso,
      fechaFin: prev?.fechaFin,
      motivo: tratForm.motivo.trim() || "Tratamiento clínico",
      responsable: editTarget?.kind === "tratamiento" ? editTarget.record.responsable : userNombre,
      resultado: tratForm.resultado ? (tratForm.resultado as ResultadoTratamiento) : undefined,
      observaciones: tratForm.observaciones.trim() || undefined,
      patologia: editTarget?.kind === "tratamiento" ? editTarget.record.patologia : undefined,
      protocoloId: editTarget?.kind === "tratamiento" ? editTarget.record.protocoloId : undefined,
      prioridad: tratForm.prioridad,
      medicamentos: keepProtocolDrugs ? prev?.medicamentos : [singleDrug],
    };

    await persist(() =>
      editTarget?.kind === "tratamiento" ? onUpdateTratamiento(base) : onAddTratamientos([base])
    );
  }
  function handleSaveVacuna(e: React.FormEvent) {
    e.preventDefault();
    if (!vacForm.nombre.trim()) {
      setError("El nombre de la vacuna es obligatorio.");
      return;
    }
    const fechaIso = parseDateInput(vacForm.fecha);
    if (!fechaIso) {
      setError("Ingresá una fecha de aplicación válida.");
      return;
    }
    const proximaDosisIso = vacForm.proximaDosis ? parseDateInput(vacForm.proximaDosis) : undefined;
    if (vacForm.proximaDosis && !proximaDosisIso) {
      setError("La fecha de próxima dosis no es válida.");
      return;
    }
    const rec: VacunaRecord = {
      id: editTarget?.kind === "vacuna" ? editTarget.record.id : nextClinicalId("VAC"),
      terneroId,
      nombre: vacForm.nombre.trim(),
      laboratorio: vacForm.laboratorio.trim() || undefined,
      lote: vacForm.lote.trim() || undefined,
      fecha: fechaIso,
      proximaDosis: proximaDosisIso,
      responsable: editTarget?.kind === "vacuna" ? editTarget.record.responsable : userNombre,
      observaciones: vacForm.observaciones.trim() || undefined,
    };
    if (editTarget?.kind === "vacuna") onUpdateVacuna(rec);
    else onAddVacuna(rec);
    onClose();
  }

  function handleSavePesaje(e: React.FormEvent) {
    e.preventDefault();
    const peso = parseFloat(pesForm.peso);
    if (Number.isNaN(peso) || peso <= 0) {
      setError("Ingresá un peso válido mayor a 0.");
      return;
    }
    const fechaIso = parseDateInput(pesForm.fecha);
    if (!fechaIso) {
      setError("Ingresá una fecha válida.");
      return;
    }
    const rec: PesajeRecord = {
      id: editTarget?.kind === "pesaje" ? editTarget.record.id : nextClinicalId("PES"),
      terneroId,
      fecha: fechaIso,
      peso,
      responsable: editTarget?.kind === "pesaje" ? editTarget.record.responsable : userNombre,
    };
    if (editTarget?.kind === "pesaje") onUpdatePesaje(rec);
    else onAddPesaje(rec);
    onClose();
  }

  function handleSaveEvaluacion(e: React.FormEvent) {
    e.preventDefault();
    const temp = evalForm.temperatura ? parseFloat(evalForm.temperatura) : undefined;
    const rec: EvaluacionRecord = {
      id: editTarget?.kind === "evaluacion" ? editTarget.record.id : nextClinicalId("EVL"),
      terneroId,
      fecha: editTarget?.kind === "evaluacion" ? editTarget.record.fecha : new Date().toISOString(),
      estadoGeneral: evalForm.estadoGeneral,
      colorMucosas: evalForm.colorMucosas,
      reflejoSuccion: evalForm.reflejoSuccion,
      temperatura: temp !== undefined && !Number.isNaN(temp) ? temp : undefined,
      heces: evalForm.heces,
      responsable: editTarget?.kind === "evaluacion" ? editTarget.record.responsable : userNombre,
      observaciones: evalForm.observaciones.trim() || undefined,
    };
    if (editTarget?.kind === "evaluacion") onUpdateEvaluacion(rec);
    else onAddEvaluacion(rec);
    onClose();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] overflow-y-auto w-[calc(100%-2rem)] max-w-xl sm:max-w-xl bg-card rounded-2xl border-border shadow-2xl p-0 gap-0 flex flex-col"
        onOpenAutoFocus={() => {
          openerRef.current = document.activeElement as HTMLElement | null;
        }}
        onCloseAutoFocus={() => {
          const opener = openerRef.current;
          if (opener && opener !== document.body && opener.isConnected) {
            opener.focus();
          }
        }}
      >
        <DialogHeader className="flex-shrink-0 px-5 py-4 border-b border-border text-left gap-0 pr-12">
          <DialogTitle className="font-serif font-bold text-lg text-foreground">
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 text-xs font-medium">
              {error}
            </div>
          )}

          {activeKind === "tratamiento" && (
            <form onSubmit={handleSaveTratamiento} className="space-y-4">
              {!editTarget && (
                <div className="grid grid-cols-2 rounded-xl border border-border overflow-hidden bg-muted/40 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setTratMode("protocolo")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      tratMode === "protocolo"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Por Patología / Protocolo
                  </button>
                  <button
                    type="button"
                    onClick={() => setTratMode("individual")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      tratMode === "individual"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Medicamento Individual
                  </button>
                </div>
              )}

              {!editTarget && tratMode === "protocolo" ? (
                protocolos.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                    No hay protocolos configurados. Creá uno desde la sección <strong>Clínica</strong> o usá carga individual.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="ev-protocolo" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                          Patología / Protocolo *
                        </label>
                        <select
                          id="ev-protocolo"
                          value={selectedProtocoloId}
                          onChange={(e) => handleSelectProtocolo(e.target.value)}
                          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                        >
                          {protocolos.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.patologia} ({p.medicamentos.length} fármacos)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ev-prot-prio" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                          Prioridad clínica
                        </label>
                        <select
                          id="ev-prot-prio"
                          value={protocolPrioridad}
                          onChange={(e) => setProtocolPrioridad(e.target.value as PrioridadClinica)}
                          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                        >
                          <option value="ALTA">ALTA</option>
                          <option value="MEDIA">MEDIA</option>
                          <option value="BAJA">BAJA</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="ev-prot-inicio" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                          Fecha inicio
                        </label>
                        <input
                          id="ev-prot-inicio"
                          type="date"
                          value={protocolFechaInicio}
                          onChange={(e) => setProtocolFechaInicio(e.target.value)}
                          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="ev-prot-hora" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                          Hora de aplicación
                        </label>
                        <input
                          id="ev-prot-hora"
                          type="time"
                          value={protocolHoraInicio}
                          onChange={(e) => setProtocolHoraInicio(e.target.value)}
                          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="ev-prot-motivo" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                          Motivo / Diagnóstico
                        </label>
                        <input
                          id="ev-prot-motivo"
                          value={protocolMotivo}
                          onChange={(e) => setProtocolMotivo(e.target.value)}
                          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                        Medicamentos contemplados por la enfermedad
                      </p>
                      {protocolMeds.map((m, idx) => (
                        <div
                          key={m.id}
                          className={`rounded-xl border p-3 space-y-2 transition-opacity ${
                            m.included ? "border-border bg-background" : "border-border/50 bg-muted/30 opacity-60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setProtocolMeds((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, included: !item.included } : item))
                                )
                              }
                              className="inline-flex items-center gap-2 text-sm font-semibold text-foreground"
                            >
                              {m.included ? (
                                <CheckSquare size={16} className="text-primary" />
                              ) : (
                                <Square size={16} className="text-muted-foreground" />
                              )}
                              {m.medicamento}
                            </button>
                            <span className="font-mono text-xs text-muted-foreground">
                              {m.duracionDias ? `${m.duracionDias} días` : "Sin fin fijo"}
                            </span>
                          </div>
                          {m.included && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                value={m.dosis}
                                aria-label={`Dosis para ${m.medicamento}`}
                                onChange={(e) =>
                                  setProtocolMeds((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, dosis: e.target.value } : item))
                                  )
                                }
                                placeholder="Dosis"
                                className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
                              />
                              <select
                                value={m.via}
                                aria-label={`Vía para ${m.medicamento}`}
                                onChange={(e) =>
                                  setProtocolMeds((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, via: e.target.value as ViaMedicamento } : item
                                    )
                                  )
                                }
                                className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
                              >
                                <option value="IM">IM</option>
                                <option value="IV">IV</option>
                                <option value="SC">SC</option>
                                <option value="Oral">Oral</option>
                                <option value="Tópico">Tópico</option>
                              </select>
                              <select
                                value={m.frecuencia}
                                aria-label={`Frecuencia para ${m.medicamento}`}
                                onChange={(e) =>
                                  setProtocolMeds((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, frecuencia: e.target.value } : item))
                                  )
                                }
                                className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
                              >
                                {frequencyOptions(m.frecuencia).map((f) => (
                                  <option key={f} value={f}>{f}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div>
                      <label htmlFor="ev-prot-obs" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Observaciones
                      </label>
                      <textarea
                        id="ev-prot-obs"
                        rows={2}
                        value={protocolObs}
                        onChange={(e) => setProtocolObs(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full min-h-11 py-2.5 disabled:opacity-60 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
                    >
                      Aplicar Protocolo y Registrar Tratamientos
                    </button>
                  </>
                )
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="trat-med" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Medicamento *
                      </label>
                      <input
                        id="trat-med"
                        value={tratForm.medicamento}
                        onChange={(e) => setTratForm({ ...tratForm, medicamento: e.target.value })}
                        placeholder="Ej: Enrofloxacina 10%"
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="trat-dosis" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Dosis *
                      </label>
                      <input
                        id="trat-dosis"
                        value={tratForm.dosis}
                        onChange={(e) => setTratForm({ ...tratForm, dosis: e.target.value })}
                        placeholder="Ej: 5 ml"
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="trat-via" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Vía
                      </label>
                      <select
                        id="trat-via"
                        value={tratForm.via}
                        onChange={(e) => setTratForm({ ...tratForm, via: e.target.value as ViaMedicamento })}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      >
                        <option value="IM">IM — Intramuscular</option>
                        <option value="IV">IV — Intravenosa</option>
                        <option value="SC">SC — Subcutánea</option>
                        <option value="Oral">Oral</option>
                        <option value="Tópico">Tópico</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="trat-freq" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Frecuencia
                      </label>
                      <select
                        id="trat-freq"
                        value={tratForm.frecuencia}
                        onChange={(e) => setTratForm({ ...tratForm, frecuencia: e.target.value })}
                        className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      >
                        {frequencyOptions(tratForm.frecuencia).map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="trat-prio" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Prioridad
                      </label>
                      <select
                        id="trat-prio"
                        value={tratForm.prioridad ?? "MEDIA"}
                        onChange={(e) => setTratForm({ ...tratForm, prioridad: e.target.value as PrioridadClinica })}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      >
                        <option value="ALTA">ALTA</option>
                        <option value="MEDIA">MEDIA</option>
                        <option value="BAJA">BAJA</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="trat-inicio" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Fecha inicio
                      </label>
                      <input
                        id="trat-inicio"
                        type="date"
                        value={tratForm.fechaInicio}
                        onChange={(e) => setTratForm({ ...tratForm, fechaInicio: e.target.value })}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="trat-hora" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Hora de aplicación
                      </label>
                      <input
                        id="trat-hora"
                        type="time"
                        value={tratForm.horaInicio}
                        onChange={(e) => setTratForm({ ...tratForm, horaInicio: e.target.value })}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="trat-dur" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Duración (días) *
                      </label>
                      <input
                        id="trat-dur"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={tratForm.duracionDias}
                        onChange={(e) => setTratForm({ ...tratForm, duracionDias: e.target.value })}
                        placeholder="Ej: 3"
                        className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="trat-motivo" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Motivo / Diagnóstico
                      </label>
                      <input
                        id="trat-motivo"
                        value={tratForm.motivo}
                        onChange={(e) => setTratForm({ ...tratForm, motivo: e.target.value })}
                        placeholder="Ej: Neumonía — fiebre 39.5°C"
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="trat-res" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                        Resultado
                      </label>
                      <select
                        id="trat-res"
                        value={tratForm.resultado ?? ""}
                        onChange={(e) =>
                          setTratForm({
                            ...tratForm,
                            resultado: e.target.value as ResultadoTratamiento | "",
                          })
                        }
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      >
                        <option value="">En curso</option>
                        <option value="Curado">Curado</option>
                        <option value="Mejorando">Mejorando</option>
                        <option value="Sin cambios">Sin cambios</option>
                        <option value="Empeoró">Empeoró</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="trat-obs" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                      Observaciones
                    </label>
                    <textarea
                      id="trat-obs"
                      rows={2}
                      value={tratForm.observaciones}
                      onChange={(e) => setTratForm({ ...tratForm, observaciones: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                      disabled={saving}
                    className="w-full min-h-11 py-2.5 disabled:opacity-60 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
                  >
                    {editTarget ? "Guardar Cambios" : "Registrar Tratamiento"}
                  </button>
                </>
              )}
            </form>
          )}

          {activeKind === "vacuna" && (
            <form onSubmit={handleSaveVacuna} className="space-y-4">
              <div>
                <label htmlFor="vac-nombre" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                  Vacuna *
                </label>
                <input
                  id="vac-nombre"
                  value={vacForm.nombre}
                  onChange={(e) => setVacForm({ ...vacForm, nombre: e.target.value })}
                  placeholder="Ej: Clostridial"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vac-lab" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Laboratorio
                  </label>
                  <input
                    id="vac-lab"
                    value={vacForm.laboratorio}
                    onChange={(e) => setVacForm({ ...vacForm, laboratorio: e.target.value })}
                    placeholder="Ej: Biogénesis"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="vac-lote" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Lote
                  </label>
                  <input
                    id="vac-lote"
                    value={vacForm.lote}
                    onChange={(e) => setVacForm({ ...vacForm, lote: e.target.value })}
                    placeholder="Ej: BIO-2215"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vac-fecha" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Fecha aplicación
                  </label>
                  <input
                    id="vac-fecha"
                    type="date"
                    value={vacForm.fecha}
                    onChange={(e) => setVacForm({ ...vacForm, fecha: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="vac-prox" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Próxima dosis
                  </label>
                  <input
                    id="vac-prox"
                    type="date"
                    value={vacForm.proximaDosis}
                    onChange={(e) => setVacForm({ ...vacForm, proximaDosis: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="vac-obs" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                  Observaciones
                </label>
                <textarea
                  id="vac-obs"
                  rows={2}
                  value={vacForm.observaciones}
                  onChange={(e) => setVacForm({ ...vacForm, observaciones: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
              >
                {editTarget ? "Guardar Cambios" : "Registrar Vacuna"}
              </button>
            </form>
          )}

          {activeKind === "pesaje" && (
            <form onSubmit={handleSavePesaje} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pes-kg" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Peso (kg) *
                  </label>
                  <input
                    id="pes-kg"
                    type="number"
                    step="0.1"
                    value={pesForm.peso}
                    onChange={(e) => setPesForm({ ...pesForm, peso: e.target.value })}
                    placeholder="Ej: 52.5"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pes-fecha" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Fecha
                  </label>
                  <input
                    id="pes-fecha"
                    type="date"
                    value={pesForm.fecha}
                    onChange={(e) => setPesForm({ ...pesForm, fecha: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
              >
                {editTarget ? "Guardar Cambios" : "Registrar Pesaje"}
              </button>
            </form>
          )}

          {activeKind === "evaluacion" && (
            <form onSubmit={handleSaveEvaluacion} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ev-estado" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Estado General
                  </label>
                  <select
                    id="ev-estado"
                    value={evalForm.estadoGeneral}
                    onChange={(e) =>
                      setEvalForm({
                        ...evalForm,
                        estadoGeneral: e.target.value as EvaluacionFormData["estadoGeneral"],
                      })
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="Estable">Estable</option>
                    <option value="Deprimido">Deprimido</option>
                    <option value="Crítico">Crítico</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-mucosas" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Color Mucosas
                  </label>
                  <select
                    id="ev-mucosas"
                    value={evalForm.colorMucosas}
                    onChange={(e) =>
                      setEvalForm({
                        ...evalForm,
                        colorMucosas: e.target.value as EvaluacionFormData["colorMucosas"],
                      })
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="Rosado">Rosado</option>
                    <option value="Pálido">Pálido</option>
                    <option value="Cianótico">Cianótico</option>
                    <option value="Ictérico">Ictérico</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ev-succion" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Reflejo Succión
                  </label>
                  <select
                    id="ev-succion"
                    value={evalForm.reflejoSuccion}
                    onChange={(e) =>
                      setEvalForm({
                        ...evalForm,
                        reflejoSuccion: e.target.value as EvaluacionFormData["reflejoSuccion"],
                      })
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Débil">Débil</option>
                    <option value="Ausente">Ausente</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-temp" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Temperatura (°C)
                  </label>
                  <input
                    id="ev-temp"
                    type="number"
                    step="0.1"
                    value={evalForm.temperatura}
                    onChange={(e) => setEvalForm({ ...evalForm, temperatura: e.target.value })}
                    placeholder="38.5"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ev-heces" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Heces
                  </label>
                  <select
                    id="ev-heces"
                    value={evalForm.heces}
                    onChange={(e) =>
                      setEvalForm({
                        ...evalForm,
                        heces: e.target.value as EvaluacionFormData["heces"],
                      })
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="Normales">Normales</option>
                    <option value="Diarrea">Diarrea</option>
                    <option value="Estreñidas">Estreñidas</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ev-obs" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                  Observaciones
                </label>
                <textarea
                  id="ev-obs"
                  rows={2}
                  value={evalForm.observaciones}
                  onChange={(e) => setEvalForm({ ...evalForm, observaciones: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
              >
                {editTarget ? "Guardar Cambios" : "Registrar Evaluación"}
              </button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
