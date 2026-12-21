import { formatAnimalId } from "../../../utils/ids";
import { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, Loader2, LogOut } from "lucide-react";
import type { Ternero } from "../../../types";
import { diasEnGuachera } from "../../../utils/dates";
import type { ExitReadiness } from "../hooks/useGuacheraState";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../app/components/ui/dialog";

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
  const openerRef = useRef<HTMLElement | null>(null);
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
  const identity = formatAnimalId(ternero.senasaId || ternero.botonIdentificatorio);

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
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
            Egreso de Guachera
          </DialogTitle>
          <DialogDescription className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mt-0.5">
            Confirmación de egreso a transición
          </DialogDescription>
        </DialogHeader>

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
      </DialogContent>
    </Dialog>
  );
}
