import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Loader2, LogOut, X } from "lucide-react";
import type { Ternero } from "../../../types";
import { diasEnGuachera } from "../../../utils/dates";
import type { ExitReadiness } from "../hooks/useGuacheraState";

interface ExitDialogProps {
  ternero: Ternero | null;
  readiness: ExitReadiness | null;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (id: string) => Promise<boolean>;
  onClearError: () => void;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground text-right break-words">{value}</span>
    </div>
  );
}

export default function ExitDialog({
  ternero,
  readiness,
  submitting,
  error,
  onClose,
  onConfirm,
  onClearError,
}: ExitDialogProps) {
  const id = ternero?.id ?? "";

  // Clear stale errors each time a different calf opens the dialog.
  useEffect(() => {
    onClearError();
  }, [id, onClearError]);

  if (!ternero) return null;

  const days = readiness?.days
    ?? (ternero.fechaIngresoGuachera ? diasEnGuachera(ternero.fechaIngresoGuachera) : null);
  const ready = readiness?.readyForExit ?? false;
  const hasReadiness = readiness != null;

  function handleClose() {
    if (submitting) return;
    onClearError();
    onClose();
  }

  async function handleConfirm() {
    if (submitting || !id) return;
    const ok = await onConfirm(id);
    if (ok) {
      onClearError();
      onClose();
    }
  }

  const sexLabel = ternero.sexo === "M" ? "Macho" : "Hembra";
  const identity = ternero.senasaId || ternero.botonIdentificatorio || "—";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-dialog-title"
        className="relative bg-card rounded-2xl shadow-2xl w-full max-w-lg border border-border max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h3 id="exit-dialog-title" className="font-serif font-bold text-lg text-foreground">Egreso de Guachera</h3>
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mt-0.5">
              Confirmación de egreso a transición
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4">
          {/* Identity */}
          <div className="mb-4">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-2">Ficha del ternero</p>
            <div className="rounded-xl border border-border bg-muted/30 px-3 py-1">
              <DetailRow label="SENASA / Botón" value={identity} />
              <DetailRow label="Caravana" value={ternero.caravana || "—"} />
              <DetailRow label="Vaca madre" value={ternero.vacaMadre || "—"} />
              <DetailRow label="Sexo" value={sexLabel} />
              <DetailRow label="Días en Guachera" value={days != null ? `${days} días` : "—"} />
            </div>
          </div>

          {/* Readiness */}
          {hasReadiness ? (
            ready ? (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 mb-4 text-sm">
                <CheckCircle2 size={15} className="mt-0.5 flex-shrink-0" />
                <span>Listo para egreso: el ternero cumple las 8 semanas.</span>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 mb-4 text-sm">
                <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
                <span>
                  El ternero todavía no cumple las 8 semanas. El backend rechazará el egreso con un 409 hasta que las cumpla.
                  {days != null ? ` Lleva ${days} días en Guachera.` : ""} Podés intentarlo igual.
                </span>
              </div>
            )
          ) : (
            <div className="flex items-start gap-2 rounded-lg bg-muted border border-border text-muted-foreground px-3 py-2 mb-4 text-sm">
              <span>Consultando la readiness del ternero…</span>
            </div>
          )}

          {/* Error from the backend (verbatim) or generic network error */}
          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 text-red-800 px-3 py-2 mb-4 text-sm">
              <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 py-2.5 bg-card border border-border text-foreground rounded-xl font-semibold text-sm hover:bg-muted disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={submitting || !id}
              className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
              {submitting ? "Egresando…" : error ? "Reintentar egreso" : "Confirmar egreso"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
