import type { AlertStatus } from "../domain/types.ts";
import { STATUS_LABELS } from "../domain/rules.ts";

const TONE: Record<AlertStatus, string> = {
  ABIERTA: "border-red-200 bg-red-50 text-red-700",
  VISTA: "border-amber-200 bg-amber-50 text-amber-800",
  CERRADA: "border-border bg-muted text-muted-foreground",
};

/** Status as text plus tone, never color alone. */
export default function AlertStatusBadge({ status }: { status: AlertStatus }) {
  return (
    <span
      className={`inline-flex flex-shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
