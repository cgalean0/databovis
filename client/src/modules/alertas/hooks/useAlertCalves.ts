import { useCallback } from "react";
import { listAlertCalves } from "../adapters/alertsApi.ts";
import type { AlertArea, AlertCalf } from "../domain/types.ts";
import { usePolledResource } from "./usePolledResource.ts";

const NONE: AlertCalf[] = [];
const CALVES_POLL_MS = 60_000;

/** Calves the peón can alert about (guachera or recría, R-01). */
export function useAlertCalves(area: AlertArea) {
  const load = useCallback(() => listAlertCalves(area), [area]);
  const { data, loading, error, refresh } = usePolledResource(`calves:${area}`, load, CALVES_POLL_MS);
  return { calves: data ?? NONE, loading, error, refresh };
}
