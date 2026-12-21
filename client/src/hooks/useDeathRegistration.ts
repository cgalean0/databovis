import { useCallback, useState } from "react";
import { ApiRequestError, registerDeath, type CalfResponse, type DeathRequest } from "../api/calves";
import type { CausaMuerte, Ternero } from "../types";

interface UseDeathRegistrationParams<T extends { id: string }> {
  performedBy: string;
  /** Endpoint used to record the death; defaults to the shared `/api/v1/calves/{id}/death`. */
  register?: (id: string, payload: DeathRequest) => Promise<CalfResponse>;
  /** Called after the server accepted the death so the area can refresh its list. */
  onRegistered: (id: string) => void | Promise<void>;
}

/** Death form flow shared by every area that can lose a calf (target, saving, error). */
export function useDeathRegistration<T extends { id: string } = Ternero>({
  performedBy,
  register = registerDeath,
  onRegistered,
}: UseDeathRegistrationParams<T>) {
  const [deathTarget, setDeathTarget] = useState<T | null>(null);
  const [savingDeath, setSavingDeath] = useState(false);
  const [deathError, setDeathError] = useState<string | null>(null);

  const openDeathForm = useCallback((t: T) => {
    setDeathError(null);
    setDeathTarget(t);
  }, []);

  const cancelDeath = useCallback(() => {
    setDeathTarget(null);
    setDeathError(null);
  }, []);

  const confirmDeath = useCallback(
    async (at: string, category: CausaMuerte, detail?: string) => {
      if (!deathTarget) return;
      setSavingDeath(true);
      setDeathError(null);
      try {
        await register(deathTarget.id, {
          at,
          category,
          ...(detail ? { detail } : {}),
          performedBy,
        });
        await onRegistered(deathTarget.id);
        setDeathTarget(null);
      } catch (error) {
        setDeathError(
          error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.",
        );
      } finally {
        setSavingDeath(false);
      }
    },
    [deathTarget, performedBy, register, onRegistered],
  );

  return { deathTarget, savingDeath, deathError, openDeathForm, cancelDeath, confirmDeath };
}
