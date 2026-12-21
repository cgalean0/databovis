import { useCallback, useEffect, useMemo, useState } from "react";
import type { Usuario } from "../../../../types/ternero";
import type { Actor, CostSettings } from "../domain/types";
import type { CostSettingsRepository } from "../ports/CostSettingsRepository";

type Command<T> = (repository: CostSettingsRepository, actor: Actor) => Promise<T>;

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

/**
 * Snapshot of the cost settings and a `run` that executes a repository command
 * as the current user (T14). The domain decides who may change prices (D-01).
 */
export function useCostSettings(repository: CostSettingsRepository, user: Pick<Usuario, "email" | "nombre" | "rol">) {
  const [settings, setSettings] = useState<CostSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const actor = useMemo<Actor>(() => ({ id: user.email, name: user.nombre, role: user.rol }), [user.email, user.nombre, user.rol]);

  const refresh = useCallback(async () => {
    try {
      setSettings(await repository.getSnapshot());
      setLoadError(null);
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, [repository]);

  useEffect(() => {
    void refresh();
    return repository.subscribe(() => void refresh());
  }, [repository, refresh]);

  const run = useCallback(
    async <T,>(command: Command<T>) => {
      const value = await command(repository, actor);
      await refresh();
      return value;
    },
    [repository, actor, refresh],
  );

  return { settings, loadError, loadIssue: settings ? repository.loadIssue() : null, run };
}
