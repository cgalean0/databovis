import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Usuario } from "../../../types/ternero";
import type { Actor, PharmacyState } from "../domain/types";
import type { PharmacyRepository } from "../ports/PharmacyRepository";

type Command<T> = (repository: PharmacyRepository, actor: Actor) => Promise<T>;

interface PharmacyContextValue {
  state: PharmacyState | null;
  loadError: string | null;
  actor: Actor;
  /** Runs a repository command as the current actor and refreshes the snapshot. Rejects with the domain error. */
  run: <T>(command: Command<T>) => Promise<T>;
  /** Announces a completed action to screen readers (polite live region). */
  announce: (message: string) => void;
  /** True while a screen holds edits that are not persisted yet (navigation should confirm first). */
  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (value: boolean) => void;
}

const PharmacyContext = createContext<PharmacyContextValue | null>(null);

export function toActor(user: Pick<Usuario, "email" | "nombre" | "rol" | "areas">): Actor {
  return { id: user.email, name: user.nombre, role: user.rol, areas: user.areas };
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

interface PharmacyProviderProps {
  repository: PharmacyRepository;
  user: Pick<Usuario, "email" | "nombre" | "rol" | "areas">;
  children: ReactNode;
}

export function PharmacyProvider({ repository, user, children }: PharmacyProviderProps) {
  const [state, setState] = useState<PharmacyState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const actor = useMemo(() => toActor(user), [user]);

  const refresh = useCallback(async () => {
    try {
      setState(await repository.getSnapshot());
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

  const announce = useCallback((message: string) => {
    // Clear first so repeating the same message is announced again.
    setAnnouncement("");
    window.setTimeout(() => setAnnouncement(message), 50);
  }, []);

  // Closing or reloading the tab with unsaved edits asks the browser to confirm.
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnsavedChanges]);

  const value = useMemo(
    () => ({ state, loadError, actor, run, announce, hasUnsavedChanges, setHasUnsavedChanges }),
    [state, loadError, actor, run, announce, hasUnsavedChanges],
  );
  return (
    <PharmacyContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </PharmacyContext.Provider>
  );
}

export function usePharmacy(): PharmacyContextValue {
  const context = useContext(PharmacyContext);
  if (!context) throw new Error("usePharmacy must be used inside <PharmacyProvider>");
  return context;
}
