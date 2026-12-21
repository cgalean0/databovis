import { useState } from "react";
import { Eye, PawPrint, XCircle } from "lucide-react";
import { formatAnimalId } from "../../../utils/ids";
import { describeError, markSeen } from "../adapters/alertsApi.ts";
import { listView, relativeTime, symptomsLabel } from "../domain/rules.ts";
import type { Alert } from "../domain/types.ts";
import { useStaffName } from "../hooks/useStaffName.ts";
import AlertStatusBadge from "./AlertStatusBadge";
import CloseAlertDialog from "./CloseAlertDialog";
import { ALERT_BOX, SECONDARY } from "./formStyles.ts";

interface AlertInboxProps {
  alerts: Alert[];
  loading: boolean;
  /** False until the server answered once; a failed first load is not "no alerts" (spec 023 S3). */
  loaded?: boolean;
  error: string | null;
  /** Retries the load right away. */
  onRetry?: () => void | Promise<void>;
  performedBy: string;
  /** Called after seen/close succeeded, with the text to announce. */
  onChanged: (message: string) => void | Promise<void>;
  onGoToAnimal: (alert: Alert) => void;
}

/** Vet inbox: non-closed alerts, newest first, with "Marcar vista", "Cerrar" and "Ir al animal" (R-04..R-06). */
export default function AlertInbox({
  alerts,
  loading,
  loaded = true,
  error,
  onRetry,
  performedBy,
  onChanged,
  onGoToAnimal,
}: AlertInboxProps) {
  const view = listView({ loading, loaded, count: alerts.length });
  const nameOf = useStaffName();
  const [closing, setClosing] = useState<Alert | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const now = new Date();

  async function handleSeen(alert: Alert) {
    if (busyId) return;
    setBusyId(alert.id);
    setActionError(null);
    try {
      await markSeen(alert.id, performedBy);
      await onChanged(`Alerta de ${alert.caravana || formatAnimalId(alert.senasaId)} marcada como vista.`);
    } catch (e) {
      setActionError(describeError(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-labelledby="alerts-inbox-title">
      <h2 id="alerts-inbox-title" className="mb-3 font-serif text-xl text-foreground">
        Alertas
      </h2>
      {error && view !== "failed" ? (
        <p role="alert" className={`mb-3 ${ALERT_BOX}`}>
          {error}
        </p>
      ) : null}
      {actionError ? (
        <p role="alert" className={`mb-3 ${ALERT_BOX}`}>
          {actionError}
        </p>
      ) : null}
      {view === "failed" ? (
        <div className="rounded-xl border border-dashed border-red-300 px-4 py-8 text-center">
          <p className="font-medium text-foreground">No pudimos cargar las alertas.</p>
          <p className="mt-1 text-sm text-muted-foreground">Revisá la señal. La lista vuelve a intentarlo sola.</p>
          {onRetry ? (
            <button type="button" onClick={() => void onRetry()} className={`mt-3 ${SECONDARY}`}>
              Reintentar ahora
            </button>
          ) : null}
        </div>
      ) : view === "loading" ? (
        <p className="text-sm text-muted-foreground">Cargando alertas…</p>
      ) : view === "empty" ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <p className="font-medium text-foreground">No hay alertas abiertas.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Cuando un peón avise de un ternero enfermo, aparece acá. La lista se actualiza sola.
          </p>
        </div>
      ) : (
        <ul aria-label="Alertas sin cerrar" className="space-y-3">
          {alerts.map((a) => (
            <li key={a.id} className="rounded-xl border border-border bg-card px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-semibold text-foreground">
                  {a.caravana || formatAnimalId(a.senasaId)}
                </span>
                <AlertStatusBadge status={a.status} />
              </div>
              <p className="mt-1 break-words text-sm text-foreground">{symptomsLabel(a.symptoms)}</p>
              {a.note ? <p className="mt-0.5 break-words text-sm text-muted-foreground">“{a.note}”</p> : null}
              <p className="mt-1 text-xs text-muted-foreground">
                {nameOf(a.reportedBy)} · {relativeTime(a.reportedAt, now)}
                {a.status === "VISTA" && a.seenBy ? ` · Vista por ${nameOf(a.seenBy)}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {a.status === "ABIERTA" ? (
                  <button
                    type="button"
                    onClick={() => void handleSeen(a)}
                    disabled={busyId !== null}
                    className={SECONDARY}
                  >
                    <Eye size={15} aria-hidden="true" />
                    {busyId === a.id ? "Marcando…" : "Marcar vista"}
                  </button>
                ) : null}
                <button type="button" onClick={() => setClosing(a)} className={SECONDARY}>
                  <XCircle size={15} aria-hidden="true" />
                  Cerrar
                </button>
                <button type="button" onClick={() => onGoToAnimal(a)} className={SECONDARY}>
                  <PawPrint size={15} aria-hidden="true" />
                  Ir al animal
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {closing ? (
        <CloseAlertDialog
          alert={closing}
          performedBy={performedBy}
          onClosed={async (closed) => {
            setClosing(null);
            await onChanged(`Alerta de ${closed.caravana || formatAnimalId(closed.senasaId)} cerrada.`);
          }}
          onCancel={() => setClosing(null)}
        />
      ) : null}
    </section>
  );
}
