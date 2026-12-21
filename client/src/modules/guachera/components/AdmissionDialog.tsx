import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { AdmissionRequest, CalfResponse, CalfSummary } from "../../../api/calves";
import { formatAnimalId } from "../../../utils/ids";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../app/components/ui/dialog";
interface AdmissionDialogProps {
  summary: CalfSummary | null;
  detail: CalfResponse | null;
  detailLoading: boolean;
  detailError: string | null;
  submitting: boolean;
  submitError: string | null;
  performedBy: string;
  onClose: () => void;
  onAdmit: (id: string, body: AdmissionRequest) => void;
}

const GENERAL_STATE: Record<string, string> = {
  ESTABLE: "Estable",
  DEPRIMIDO: "Deprimido",
  CRITICO: "Crítico",
};

const MUCOUS: Record<string, string> = {
  ROSADO: "Rosado",
  PALIDO: "Pálido",
  CIANOTICO: "Cianótico",
  ICTERICO: "Ictérico",
};

const REFLEX: Record<string, string> = {
  NORMAL: "Normal",
  DEBIL: "Débil",
  AUSENTE: "Ausente",
};

function label(map: Record<string, string>, value: string | null | undefined): string {
  if (!value) return "—";
  return map[value] ?? value;
}

function formatLocalDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.slice(0, 16).replace("T", " ");
}

function DetailRow({ label: rowLabel, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{rowLabel}</span>
      <span className="text-sm text-foreground text-right break-words">{value}</span>
    </div>
  );
}

export default function AdmissionDialog({
  summary,
  detail,
  detailLoading,
  detailError,
  submitting,
  submitError,
  performedBy,
  onClose,
  onAdmit,
}: AdmissionDialogProps) {
  const openerRef = useRef<HTMLElement | null>(null);
  const id = summary?.id ?? detail?.id ?? "";
  const [senasa, setSenasa] = useState("");
  const [weight, setWeight] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  // Reset the editable fields whenever a different calf is opened.
  useEffect(() => {
    setSenasa(summary?.senasaId ?? "");
    setWeight("");
    setLocalError(null);
  }, [id, summary?.senasaId]);

  const birthDateTime = detail?.birthDateTime ?? summary?.birthDateTime ?? null;
  const sexo = (detail?.sex ?? summary?.sex ?? "").toUpperCase();
  const pesoNacimiento = detail?.weightKg ?? summary?.weightKg ?? null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !id) return;

    const normalized = senasa.trim().toUpperCase();
    if (!normalized) {
      setLocalError("El Botón es obligatorio.");
      return;
    }

    let admissionWeightKg: number | null = null;
    const rawWeight = weight.trim();
    if (rawWeight !== "") {
      const normalizedWeight = rawWeight.replace(",", ".");
      if (!/^\d+([.]\d)?$/.test(normalizedWeight)) {
        setLocalError("El peso admite hasta un decimal y no puede ser negativo.");
        return;
      }
      const numericWeight = Number(normalizedWeight);
      if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
        setLocalError("El peso de ingreso debe ser mayor a 0.");
        return;
      }
      admissionWeightKg = numericWeight;
    }

    setLocalError(null);
    onAdmit(id, { senasaId: normalized, admissionWeightKg, performedBy });
  }

  const visibleError = localError ?? submitError;

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !submitting) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto w-[calc(100%-2rem)] max-w-lg sm:max-w-lg bg-card rounded-2xl border-border shadow-2xl p-0 gap-0"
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
        <DialogHeader className="px-5 py-4 border-b border-border text-left gap-0 pr-12">
          <DialogTitle className="font-serif font-bold text-lg text-foreground">
            Alta en Guachera
          </DialogTitle>
          <DialogDescription className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mt-0.5">
            Validación de información para el ingreso
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 py-4">
          {/* Detail */}
          <div className="mb-4">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-2">Ficha del ternero</p>
            {detailLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-3">
                <Loader2 size={15} className="animate-spin" /> Cargando ficha…
              </div>
            ) : (
              <>
                {detailError && (
                  <div role="alert" aria-live="assertive" className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 mb-2 text-xs">
                    <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                    <span>{detailError} Podés continuar con los datos del resumen.</span>
                  </div>
                )}
                <div className="rounded-xl border border-border bg-muted/30 px-3 py-1">
                  <DetailRow label="Botón" value={formatAnimalId(detail?.senasaId) ?? formatAnimalId(summary?.senasaId) ?? "—"} />
                  <DetailRow label="Caravana" value={formatAnimalId(detail?.caravana) ?? formatAnimalId(summary?.caravana) ?? "—"} />
                  <DetailRow label="Fecha Nac." value={formatLocalDateTime(birthDateTime)} />
                  <DetailRow label="Sexo" value={sexo === "H" ? "Hembra" : sexo === "M" ? "Macho" : "—"} />
                  <DetailRow label="Nro. Madre" value={formatAnimalId(detail?.motherCow) ?? "—"} />
                  <DetailRow label="Peso nac." value={pesoNacimiento != null ? `${pesoNacimiento} kg` : "—"} />
                  <DetailRow label="Estado gral." value={label(GENERAL_STATE, detail?.generalState)} />
                  <DetailRow label="Mucosas" value={label(MUCOUS, detail?.mucousColor)} />
                  <DetailRow label="Reflejo" value={label(REFLEX, detail?.suctionReflex)} />
                  <DetailRow label="Notas" value={detail?.notes ?? "—"} />
                </div>
              </>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Botón a confirmar
              </label>
              <input
                value={senasa}
                onChange={(e) => setSenasa(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                disabled={submitting}
                className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm uppercase focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 disabled:opacity-60"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Confirmá el número de botón físico. Debe coincidir con el del ternero.
              </p>
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">
                Peso de ingreso (kg, opcional)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Ej. 41.5"
                autoComplete="off"
                disabled={submitting}
                className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 disabled:opacity-60"
              />
            </div>

            <div className="rounded-lg bg-muted/40 border border-border px-3 py-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                Registrado por
              </span>
              <p className="text-sm text-foreground">{performedBy || "—"}</p>
            </div>

            {visibleError && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 text-red-800 px-3 py-2 text-sm">
                <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
                <span>{visibleError}</span>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 py-2.5 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting || !id}
                className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {submitting ? "Ingresando…" : "Ingresar"}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
