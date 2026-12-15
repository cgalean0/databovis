import { useEffect, useState } from "react";
import { ClipboardList, Pencil, Plus, Trash2, X } from "lucide-react";
import type {
  PrioridadClinica,
  ProtocoloMedicamento,
  ProtocoloSanitario,
  ViaMedicamento,
} from "../../../app/data/clinicalTypes";
import { nextClinicalId } from "../hooks/useClinicalLocalStore";

interface ProtocolosModalProps {
  open: boolean;
  protocolos: ProtocoloSanitario[];
  onClose: () => void;
  onSave: (protocolo: ProtocoloSanitario) => void;
  onDelete: (id: string) => void;
}

const VIAS: { value: ViaMedicamento; label: string }[] = [
  { value: "IM", label: "IM — Intramuscular" },
  { value: "IV", label: "IV — Intravenosa" },
  { value: "SC", label: "SC — Subcutánea" },
  { value: "Oral", label: "Oral" },
  { value: "Tópico", label: "Tópico" },
];

const FRECUENCIAS = [
  { value: "c/24h", label: "Cada 24h" },
  { value: "c/12h", label: "Cada 12h" },
  { value: "c/8h", label: "Cada 8h" },
  { value: "c/48h", label: "Cada 48h" },
  { value: "dosis única", label: "Dosis única" },
];

const PRIORIDAD_BADGE: Record<PrioridadClinica, string> = {
  ALTA: "bg-red-50 text-red-700 border-red-200",
  MEDIA: "bg-amber-50 text-amber-700 border-amber-200",
  BAJA: "bg-slate-100 text-slate-700 border-slate-200",
};

function blankMed(): ProtocoloMedicamento {
  return {
    id: nextClinicalId("PMED"),
    medicamento: "",
    dosis: "",
    via: "IM",
    frecuencia: "c/24h",
    duracionDias: 3,
    observaciones: "",
  };
}

export default function ProtocolosModal({
  open,
  protocolos,
  onClose,
  onSave,
  onDelete,
}: ProtocolosModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [patologia, setPatologia] = useState("");
  const [prioridadDefault, setPrioridadDefault] = useState<PrioridadClinica>("ALTA");
  const [observaciones, setObservaciones] = useState("");
  const [medicamentos, setMedicamentos] = useState<ProtocoloMedicamento[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    setEditingId(null);
    setPatologia("");
    setPrioridadDefault("ALTA");
    setObservaciones("");
    setMedicamentos([]);
    setFormError(null);
  }, [open]);

  if (!open) return null;

  const isEditing = editingId !== null;

  function startNew() {
    setEditingId("NEW");
    setPatologia("");
    setPrioridadDefault("ALTA");
    setObservaciones("");
    setMedicamentos([blankMed()]);
    setFormError(null);
  }

  function startEdit(p: ProtocoloSanitario) {
    setEditingId(p.id);
    setPatologia(p.patologia);
    setPrioridadDefault(p.prioridadDefault);
    setObservaciones(p.observaciones ?? "");
    setMedicamentos(p.medicamentos.map((m) => ({ ...m })));
    setFormError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setFormError(null);
  }

  function updateMed(index: number, patch: Partial<ProtocoloMedicamento>) {
    setMedicamentos((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  }

  function removeMed(index: number) {
    setMedicamentos((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanPatologia = patologia.trim();
    if (!cleanPatologia) {
      setFormError("Ingresá el nombre de la patología o enfermedad.");
      return;
    }
    const validMeds = medicamentos
      .map((m) => ({
        ...m,
        medicamento: m.medicamento.trim(),
        dosis: m.dosis.trim(),
        observaciones: m.observaciones?.trim() || undefined,
      }))
      .filter((m) => m.medicamento.length > 0 && m.dosis.length > 0);

    if (validMeds.length === 0) {
      setFormError("Agregá al menos un medicamento con nombre y dosis.");
      return;
    }

    onSave({
      id: editingId === "NEW" || !editingId ? nextClinicalId("PROT") : editingId,
      patologia: cleanPatologia,
      prioridadDefault,
      observaciones: observaciones.trim() || undefined,
      medicamentos: validMeds,
    });
    cancelEdit();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="protocolos-modal-title"
        className="relative bg-card rounded-2xl shadow-2xl border border-border w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <ClipboardList size={16} />
            </div>
            <div>
              <h3 id="protocolos-modal-title" className="font-serif font-bold text-lg text-foreground">
                Protocolos por Patología
              </h3>
              <p className="text-xs text-muted-foreground">
                Conjuntos de medicamentos aplicados automáticamente según enfermedad
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar protocolos"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!isEditing ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                  {protocolos.length} {protocolos.length === 1 ? "protocolo configurado" : "protocolos configurados"}
                </p>
                <button
                  type="button"
                  onClick={startNew}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
                >
                  <Plus size={14} /> Nuevo Protocolo
                </button>
              </div>

              {protocolos.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    Todavía no hay protocolos cargados. Creá uno para agilizar tratamientos frecuentes.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {protocolos.map((p) => (
                    <div key={p.id} className="rounded-xl border border-border bg-background p-4">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold text-sm text-foreground">{p.patologia}</h4>
                          <span className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border ${PRIORIDAD_BADGE[p.prioridadDefault]}`}>
                            Prioridad {p.prioridadDefault}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {p.medicamentos.length} {p.medicamentos.length === 1 ? "fármaco" : "fármacos"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            aria-label={`Editar protocolo ${p.patologia}`}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(p.id)}
                            aria-label={`Eliminar protocolo ${p.patologia}`}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      {p.observaciones && (
                        <p className="text-xs text-muted-foreground mb-2">{p.observaciones}</p>
                      )}
                      <ul className="space-y-1.5">
                        {p.medicamentos.map((m) => (
                          <li
                            key={m.id}
                            className="text-xs bg-card border border-border/70 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                          >
                            <span className="font-medium text-foreground">{m.medicamento}</span>
                            <span className="font-mono text-muted-foreground">
                              {m.dosis} · {m.via} · {m.frecuencia}
                              {m.duracionDias ? ` · ${m.duracionDias}d` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 text-xs font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prot-patologia" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Patología / Enfermedad *
                  </label>
                  <input
                    id="prot-patologia"
                    value={patologia}
                    onChange={(e) => setPatologia(e.target.value)}
                    placeholder="Ej: Neumonía"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
                <div>
                  <label htmlFor="prot-prioridad" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                    Prioridad por defecto
                  </label>
                  <select
                    id="prot-prioridad"
                    value={prioridadDefault}
                    onChange={(e) => setPrioridadDefault(e.target.value as PrioridadClinica)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
                  >
                    <option value="ALTA">ALTA</option>
                    <option value="MEDIA">MEDIA</option>
                    <option value="BAJA">BAJA</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prot-obs" className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                  Observaciones del protocolo
                </label>
                <input
                  id="prot-obs"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Indicaciones generales..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                    Medicamentos contemplados ({medicamentos.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setMedicamentos((prev) => [...prev, blankMed()])}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <Plus size={13} /> Agregar fármaco
                  </button>
                </div>

                {medicamentos.map((med, idx) => (
                  <div key={med.id} className="rounded-xl border border-border bg-background p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground">Fármaco #{idx + 1}</span>
                      {medicamentos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMed(idx)}
                          aria-label={`Quitar fármaco ${idx + 1}`}
                          className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 size={12} /> Quitar
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor={`med-name-${med.id}`} className="block text-[11px] text-muted-foreground mb-1">
                          Medicamento *
                        </label>
                        <input
                          id={`med-name-${med.id}`}
                          value={med.medicamento}
                          onChange={(e) => updateMed(idx, { medicamento: e.target.value })}
                          placeholder="Ej: Florfenicol 30%"
                          className="w-full rounded-lg border border-border bg-card px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor={`med-dosis-${med.id}`} className="block text-[11px] text-muted-foreground mb-1">
                          Dosis *
                        </label>
                        <input
                          id={`med-dosis-${med.id}`}
                          value={med.dosis}
                          onChange={(e) => updateMed(idx, { dosis: e.target.value })}
                          placeholder="Ej: 2 ml / 15 kg"
                          className="w-full rounded-lg border border-border bg-card px-3 py-1.5 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label htmlFor={`med-via-${med.id}`} className="block text-[11px] text-muted-foreground mb-1">
                          Vía
                        </label>
                        <select
                          id={`med-via-${med.id}`}
                          value={med.via}
                          onChange={(e) => updateMed(idx, { via: e.target.value as ViaMedicamento })}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm"
                        >
                          {VIAS.map((v) => (
                            <option key={v.value} value={v.value}>{v.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`med-freq-${med.id}`} className="block text-[11px] text-muted-foreground mb-1">
                          Frecuencia
                        </label>
                        <select
                          id={`med-freq-${med.id}`}
                          value={med.frecuencia}
                          onChange={(e) => updateMed(idx, { frecuencia: e.target.value })}
                          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm"
                        >
                          {FRECUENCIAS.map((f) => (
                            <option key={f.value} value={f.value}>{f.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`med-days-${med.id}`} className="block text-[11px] text-muted-foreground mb-1">
                          Duración (días)
                        </label>
                        <input
                          id={`med-days-${med.id}`}
                          type="number"
                          min={1}
                          value={med.duracionDias ?? ""}
                          onChange={(e) =>
                            updateMed(idx, {
                              duracionDias: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                          placeholder="3"
                          className="w-full rounded-lg border border-border bg-card px-3 py-1.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
                >
                  Guardar Protocolo
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
