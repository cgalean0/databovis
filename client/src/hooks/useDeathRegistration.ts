import { useCallback, useState } from "react";
import { ApiRequestError, registerDeath } from "../api/calves";
import type { CausaMuerte, Ternero } from "../types";

interface UseDeathRegistrationParams {
  performedBy: string;
  /** Called after the server accepted the death so the area can refresh its list. */
  onRegistered: (id: string) => void | Promise<void>;
}

/** Death form flow shared by every area that can lose a calf (target, saving, error). */
export function useDeathRegistration({ performedBy, onRegistered }: UseDeathRegistrationParams) {
  const [deathTarget, setDeathTarget] = useState<Ternero | null>(null);
  const [savingDeath, setSavingDeath] = useState(false);
  const [deathError, setDeathError] = useState<string | null>(null);

  const openDeathForm = useCallback((t: Ternero) => {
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
        await registerDeath(deathTarget.id, {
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
    [deathTarget, performedBy, onRegistered],
  );

  return { deathTarget, savingDeath, deathError, openDeathForm, cancelDeath, confirmDeath };
}
