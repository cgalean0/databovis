import { useCallback, useEffect, useRef, useState } from "react";
import { describeError } from "../adapters/alertsApi.ts";

export const POLL_INTERVAL_MS = 15_000;

/**
 * Loads a resource now and again every `intervalMs` (R-04). Requests never
 * overlap: a refresh asked while one is in flight runs once more right after it,
 * so a result that predates a just-made change is never the last one shown.
 * The timer and any pending result are dropped on unmount or when `key` changes.
 */
export function usePolledResource<T>(key: string, load: () => Promise<T>, intervalMs = POLL_INTERVAL_MS) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  const tickRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    let cancelled = false;
    let inFlight: Promise<void> | null = null;
    let again = false;

    function tick(): Promise<void> {
      if (cancelled) return Promise.resolve();
      if (inFlight) {
        again = true;
        return inFlight;
      }
      inFlight = (async () => {
        try {
          const value = await loadRef.current();
          if (!cancelled) {
            setData(value);
            setError(null);
          }
        } catch (e) {
          if (!cancelled) setError(describeError(e));
        } finally {
          inFlight = null;
          if (!cancelled) setLoading(false);
        }
        if (again && !cancelled) {
          again = false;
          await tick();
        }
      })();
      return inFlight;
    }

    setData(null);
    setLoading(true);
    setError(null);
    tickRef.current = tick;
    void tick();
    const timer = setInterval(() => {
      if (!document.hidden) void tick();
    }, intervalMs);
    // Ticks are skipped while the tab is hidden, so catch up as soon as it is shown again.
    const onVisible = () => {
      if (!document.hidden) void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key, intervalMs]);

  const refresh = useCallback(() => tickRef.current(), []);
  return { data, loading, error, refresh };
}
