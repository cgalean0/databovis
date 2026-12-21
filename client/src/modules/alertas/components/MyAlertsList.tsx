import { formatAnimalId } from "../../../utils/ids";
import { listView, relativeTime, symptomsLabel } from "../domain/rules.ts";
import type { Alert } from "../domain/types.ts";
import { useStaffName } from "../hooks/useStaffName.ts";
import AlertStatusBadge from "./AlertStatusBadge";
import { ALERT_BOX, SECONDARY } from "./formStyles.ts";

interface MyAlertsListProps {
  alerts: Alert[];
  loading: boolean;
  /** False until the server answered once; a failed first load is not "no alerts" (spec 023 S3). */
  loaded?: boolean;
  error: string | null;
  /** Retries the load right away. */
  onRetry?: () => void | Promise<void>;
}

/** "Mis alertas": the peón's own alerts with status and the vet's closing note (R-07). */
export default function MyAlertsList({ alerts, loading, loaded = true, error, onRetry }: MyAlertsListProps) {
  const view = listView({ loading, loaded, count: alerts.length });
  const nameOf = useStaffName();
  const now = new Date();
  return (
    <div>
      {error && view !== "failed" ? (
        <p role="alert" className={`mb-3 ${ALERT_BOX}`}>
          {error}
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
          <p className="font-medium text-foreground">Todavía no avisaste ningún ternero.</p>
          <p className="mt-1 text-sm text-muted-foreground">Tus alertas y su estado aparecen acá.</p>
        </div>
      ) : (
        <ul aria-label="Mis alertas" className="space-y-2">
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
              <p className="mt-1 text-xs text-muted-foreground">{relativeTime(a.reportedAt, now)}</p>
              {a.status !== "ABIERTA" && a.seenBy ? (
                <p className="mt-1 text-xs text-muted-foreground">Vista por {nameOf(a.seenBy)}.</p>
              ) : null}
              {a.status === "CERRADA" && a.closingNote ? (
                <p className="mt-2 break-words rounded-lg bg-muted px-3 py-2 text-sm text-foreground">
                  <span className="font-semibold">Cierre{a.closedBy ? ` (${nameOf(a.closedBy)})` : ""}:</span>{" "}
                  {a.closingNote}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
