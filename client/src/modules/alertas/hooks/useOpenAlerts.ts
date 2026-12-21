import { useCallback } from "react";
import { listAlerts } from "../adapters/alertsApi.ts";
import type { Alert, AlertArea } from "../domain/types.ts";
import { usePolledResource } from "./usePolledResource.ts";

const NONE: Alert[] = [];

/** Non-closed alerts of an area for the vet panel, polled every 15 s (R-04). Count = alerts.length. */
export function useOpenAlerts(area: AlertArea) {
  const load = useCallback(() => listAlerts(area, { open: true }), [area]);
  const { data, loading, error, refresh } = usePolledResource(`open:${area}`, load);
  return { alerts: data ?? NONE, loaded: data !== null, loading, error, refresh };
}
