import { useCallback } from "react";
import { listMyAlerts } from "../adapters/alertsApi.ts";
import type { Alert } from "../domain/types.ts";
import { usePolledResource } from "./usePolledResource.ts";

const NONE: Alert[] = [];

/** The peón's own alerts with their status (R-07); polled so a closing note shows up without reloading. */
export function useMyAlerts(email: string) {
  const load = useCallback(() => listMyAlerts(email), [email]);
  const { data, loading, error, refresh } = usePolledResource(`mine:${email}`, load);
  return { alerts: data ?? NONE, loaded: data !== null, loading, error, refresh };
}
