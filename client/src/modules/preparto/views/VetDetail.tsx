import { useRef, useState } from "react";
import { animalNumber, formatAnimalId } from "../../../utils/ids";
import {
  ArrowLeft, AlertTriangle, CheckCircle,
} from "lucide-react";
import type { Ternero, Sexo } from "../../../types";
import { fmtDate } from "../../../utils/dates";
import { isDeslechado } from "../../../utils/stages";
import { StatusPill, EstadoText, StageBadge } from "../../../components/ui/display";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../app/components/ui/dialog";

interface VetDetailProps {
  selected: Ternero;
  onBack: () => void;
  /** Omit when admission is not done from this view (it lives in the Guachera panel, R-08). */
  onVetAction?: (id: string, action: "LISTO" | "NO_LISTO" | "INGRESADO", pesoIngreso?: number) => void;
  ingresoPesoModal?: { terneroId: string; sexo: Sexo } | null;
  setIngresoPesoModal?: (m: { terneroId: string; sexo: Sexo } | null) => void;
}

function InfoRow({ label, value }: { label: string; value: string | React.ReactNode }) {
  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-0.5">{label}</p>
      <div className="text-foreground font-medium text-sm">{value}</div>
    </div>
  );
}

function PesoIngresoModal({
  terneroId,
  onConfirm,
  onCancel,
}: {
  terneroId: string;
  onConfirm: (terneroId: string, peso?: number) => void;
  onCancel: () => void;
}) {
  const openerRef = useRef<HTMLElement | null>(null);
  const [pesoValue, setPesoValue] = useState("");

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto w-[calc(100%-2rem)] max-w-sm sm:max-w-sm bg-card rounded-2xl border-border shadow-2xl p-6"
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
        <DialogHeader className="gap-1 text-left pr-8">
          <DialogTitle className="font-serif font-bold text-lg text-foreground">
            Ingresar a Guachera
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Podés registrar el peso de la hembra al ingreso (opcional)
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Peso al ingreso (kg)</label>
            <input
              type="number"
              step="0.1"
              min={0}
              value={pesoValue}
              onChange={(e) => setPesoValue(e.target.value)}
              placeholder="Ej: 40"
              className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-3 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                const p = parseFloat(pesoValue);
                if (pesoValue && !isNaN(p) && p > 0) {
                  onConfirm(terneroId, p);
                } else {
                  onConfirm(terneroId);
                }
              }}
              className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90"
            >
              Confirmar Ingreso
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function VetDetail({
  selected,
  onBack,
  onVetAction,
  ingresoPesoModal = null,
  setIngresoPesoModal = () => {},
}: VetDetailProps) {
  const t = selected;
  const hoursOld = Math.floor((Date.now() - new Date(t.fechaNacimiento).getTime()) / 3_600_000);
  const canEditBirth = hoursOld < 24;

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="bg-primary sticky top-0 z-10 shadow-sm">
        <div className="max-w-2xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={onBack} aria-label="Volver" className="p-1.5 rounded-full hover:bg-primary-foreground/10 text-primary-foreground/70 hover:text-primary-foreground transition-all">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-mono text-xs tracking-[0.2em] uppercase text-primary-foreground/50">Ficha detallada</p>
            <h1 className="font-serif font-bold text-xl text-primary-foreground leading-tight truncate"><span className="font-mono text-[32px] leading-none tabular-nums">{animalNumber(t)}</span> — Vaca {formatAnimalId(t.vacaMadre)}</h1>
          </div>
          <StatusPill estado={t.estadoPreparto} />
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6 pb-10 space-y-5">
        {!canEditBirth && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle size={17} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-800">Han pasado más de 24 horas desde el nacimiento. La fecha de nacimiento no puede modificarse.</p>
          </div>
        )}

        <section className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="bg-muted px-5 py-3 border-b border-border">
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">Identificación</p>
          </div>
          <div className="p-5 grid grid-cols-2 gap-x-10 gap-y-5">
            <InfoRow label="Caravana" value={t.caravana || "—"} />
            <InfoRow label="Botón RFID" value={t.botonIdentificatorio || "—"} />
            <InfoRow label="Vaca Madre" value={t.vacaMadre} />
            <InfoRow label="Nacimiento" value={fmtDate(t.fechaNacimiento)} />
            <InfoRow label="Edad" value={`${hoursOld} horas`} />
            <InfoRow label="Peso al Nacer" value={`${t.peso} kg`} />
            <InfoRow label="Sexo" value={t.sexo === "M" ? "Macho" : "Hembra"} />
            <InfoRow label="Registrado por" value={t.creadoPor} />
            <InfoRow label="Fecha de registro" value={fmtDate(t.fechaCreacion)} />
          </div>
        </section>

        <section className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="bg-muted px-5 py-3 border-b border-border">
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">Evaluación Clínica</p>
          </div>
          <div className="p-5 grid grid-cols-2 gap-x-10 gap-y-5">
            <InfoRow label="Estado General" value={<EstadoText estado={t.estadoGeneral} />} />
            <InfoRow label="Color de Mucosas" value={t.colorMucosas} />
            <InfoRow label="Reflejo de Succión" value={t.reflejoSuccion} />
          </div>
        </section>

        <section className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="bg-muted px-5 py-3 border-b border-border">
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">Factores de Riesgo</p>
          </div>
          <div className="p-5 grid grid-cols-2 gap-3">
            {([
              { label: "Dif. Respiratoria", value: t.dificultadRespiratoria },
              { label: "Debilidad", value: t.debilidad },
              { label: "Malformaciones", value: t.malformaciones },
              { label: "Parto Distócico", value: t.partoDistocico },
            ]).map(({ label, value }) => (
              <div key={label} className={`rounded-xl px-4 py-3.5 border ${value ? "bg-red-50 border-red-200" : "bg-muted border-border"}`}>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">{label}</p>
                <p className={`font-semibold text-sm ${value ? "text-red-700" : "text-muted-foreground"}`}>{value ? "Sí" : "No"}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="bg-muted px-5 py-3 border-b border-border">
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">Guachera</p>
          </div>
          <div className="p-5 space-y-4">
            {t.fechaIngresoGuachera ? (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <p className="font-mono text-xs uppercase tracking-widest text-blue-600 mb-1">Fecha de Ingreso</p>
                  <p className="font-semibold text-blue-900">{fmtDate(t.fechaIngresoGuachera)}</p>
                </div>
                {t.etapaActual && (
                  <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
                    <div className="flex-1">
                      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">Etapa Actual</p>
                      <StageBadge etapa={t.etapaActual} />
                    </div>
                    {isDeslechado(t.etapaActual) && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg">
                        <CheckCircle size={12} /> Deslechado
                      </span>
                    )}
                  </div>
                )}
                {t.historialEtapas && t.historialEtapas.length > 0 && (
                  <div className="bg-card border border-border rounded-xl p-4">
                    <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-3">Historial de Etapas</p>
                    <div className="space-y-2.5">
                      {t.historialEtapas.map((c, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary/30 flex-shrink-0" />
                          <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">{fmtDate(c.fecha)}</span>
                          <span className="text-xs text-foreground">
                            {c.desde ? <>{c.desde} → {c.hasta}</> : <>Asignado: {c.hasta}</>}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-muted-foreground text-sm">No ingresado a guachera aún.</p>
            )}
          </div>
        </section>

        <div className="flex gap-3 pt-1">
          {t.estadoPreparto === "LISTO" && !onVetAction && (
            <div className="flex-1 text-center py-4 text-muted-foreground text-sm font-medium bg-muted rounded-xl">
              Listo: se ingresa desde el panel de Guachera
            </div>
          )}
          {t.estadoPreparto === "LISTO" && onVetAction && (
            <button
              onClick={() => {
                if (t.sexo === "H") {
                  setIngresoPesoModal({ terneroId: t.id, sexo: t.sexo });
                } else {
                  onVetAction?.(t.id, "INGRESADO");
                }
              }}
              className="flex-1 bg-primary text-primary-foreground py-4 rounded-xl font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
            >
              Ingresar a Guachera
            </button>
          )}
          {(t.estadoPreparto === "EN_REVISION" || t.estadoPreparto === "NO_LISTO") && (
            <div className="flex-1 text-center py-4 text-muted-foreground text-sm font-medium bg-muted rounded-xl">
              Pendiente de aprobación del partero
            </div>
          )}
          {t.estadoPreparto === "INGRESADO" && (
            <div className="flex-1 text-center py-4 text-muted-foreground text-sm font-medium bg-muted rounded-xl">
              Ya ingresado a guachera
            </div>
          )}
        </div>

        {ingresoPesoModal && onVetAction && (
          <PesoIngresoModal
            terneroId={ingresoPesoModal.terneroId}
            onConfirm={(id, peso) => {
              onVetAction?.(id, "INGRESADO", peso);
              setIngresoPesoModal(null);
            }}
            onCancel={() => setIngresoPesoModal(null)}
          />
        )}
      </main>
    </div>
  );
}
