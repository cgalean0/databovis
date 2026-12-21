import { useState, useCallback, useMemo } from "react";
import type { Ternero, Sexo, View } from "../../../types";
import { ApiRequestError, markReady } from "../../../api/calves";
import { toTernero } from "../../../api/adapters";
import type { PrePartoFormData } from "../components/PrePartoForm";

export interface UsePrePartoStateParams {
  serverTerneros: Ternero[];
  setServerTerneros: React.Dispatch<React.SetStateAction<Ternero[]>>;
  pendingTerneros: Ternero[];
  setPendingTerneros: React.Dispatch<React.SetStateAction<Ternero[]>>;
  currentUser: { email: string; nombre: string } | null;
  setView: (v: View) => void;
  setSelected: (t: Ternero | null) => void;
  /** Called when the server says the calf already left preparto, so the list can reload. */
  onLeftPreparto?: () => void | Promise<void>;
}

export function usePrePartoState({
  serverTerneros,
  setServerTerneros,
  pendingTerneros,
  setPendingTerneros,
  currentUser,
  setView,
  setSelected,
  onLeftPreparto,
}: UsePrePartoStateParams) {
  const [editingTernero, setEditingTernero] = useState<Ternero | null>(null);
  const [offline, setOffline] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [ingresoPesoModal, setIngresoPesoModal] = useState<{
    terneroId: string;
    sexo: Sexo;
  } | null>(null);

  // ── Derived data ─────────────────────────────────────────────
  const parteroTerneros = useMemo(
    () => [
      ...pendingTerneros.filter((t) => t.creadoPor === currentUser?.email),
      ...serverTerneros,
    ],
    [pendingTerneros, serverTerneros, currentUser?.email]
  );

  const mine = useMemo(
    () =>
      parteroTerneros
        .filter(
          (t) =>
            t.creadoPor === currentUser?.email ||
            t.estadoPreparto === "EN_PREPARTO" ||
            t.estadoPreparto === "LISTO"
        )
        .sort((a, b) => b.fechaNacimiento.localeCompare(a.fechaNacimiento)),
    [parteroTerneros, currentUser?.email]
  );

  const listos = useMemo(
    () => serverTerneros.filter((t) => t.estadoPreparto === "LISTO"),
    [serverTerneros]
  );

  const enRevision = useMemo(
    () => serverTerneros.filter((t) => t.estadoPreparto === "EN_REVISION"),
    [serverTerneros]
  );

  const noListos = useMemo(
    () => serverTerneros.filter((t) => t.estadoPreparto === "NO_LISTO"),
    [serverTerneros]
  );

  const ingresados = useMemo(
    () => serverTerneros.filter((t) => t.estadoPreparto === "INGRESADO"),
    [serverTerneros]
  );

  // ── Handlers ─────────────────────────────────────────────────
  const toggleOffline = useCallback(() => {
    if (offline) {
      setSyncing(true);
      setTimeout(() => {
        setServerTerneros((prev) => [...pendingTerneros, ...prev]);
        setPendingTerneros([]);
        setSyncing(false);
        setOffline(false);
      }, 1800);
    } else {
      setOffline(true);
    }
  }, [offline, pendingTerneros, setServerTerneros, setPendingTerneros]);

  const parteroMarkAsListo = useCallback(
    async (id: string) => {
      const serverCalf = serverTerneros.find((t) => t.id === id);

      if (serverCalf) {
        // Never touch an already admitted calf.
        if (serverCalf.estadoPreparto === "INGRESADO") return;
        if (!currentUser?.email) return;

        setSyncing(true);
        try {
          const updated = await markReady(id, currentUser.email);
          const ternero = toTernero(updated);
          setServerTerneros((prev) =>
            prev.map((t) => (t.id === id ? ternero : t))
          );
        } catch (error) {
          // Do not show "Listo" without persistence: leave state untouched.
          if (error instanceof ApiRequestError && error.status === 409) {
            // The calf already left preparto (e.g. guachera admitted it): say so, not "check the connection".
            window.alert(error.message);
            await onLeftPreparto?.();
          } else {
            window.alert(
              "No se pudo marcar el ternero como listo. Verificá la conexión e intentá de nuevo."
            );
          }
        } finally {
          setSyncing(false);
        }
        return;
      }

      // Offline-only calf: mark it locally until it syncs.
      setPendingTerneros((prev) =>
        prev.map((t) =>
          t.id === id && t.estadoPreparto !== "INGRESADO"
            ? { ...t, estadoPreparto: "LISTO" as const }
            : t
        )
      );
    },
    [serverTerneros, currentUser?.email, setServerTerneros, setPendingTerneros, onLeftPreparto]
  );

  const handleFormSave = useCallback(
    (data: PrePartoFormData) => {
      if (editingTernero) {
        const updated: Ternero = { ...editingTernero, ...data };
        setServerTerneros((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t))
        );
        setPendingTerneros((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t))
        );
        setEditingTernero(null);
      } else {
        const totalCount = serverTerneros.length + pendingTerneros.length;
        const next: Ternero = {
          ...data,
          id: `T-${String(totalCount + 1).padStart(3, "0")}`,
          estadoPreparto: "EN_REVISION",
          creadoPor: currentUser?.email || "",
          fechaCreacion: new Date().toISOString(),
        };
        if (offline) {
          setPendingTerneros((prev) => [next, ...prev]);
        } else {
          setServerTerneros((prev) => [next, ...prev]);
        }
      }
      setView("partero-dashboard");
    },
    [
      editingTernero,
      serverTerneros.length,
      pendingTerneros.length,
      currentUser?.email,
      offline,
      setServerTerneros,
      setPendingTerneros,
      setView,
    ]
  );

  const handleEdit = useCallback(
    (t: Ternero) => {
      setEditingTernero(t);
      setView("partero-form");
    },
    [setView]
  );

  const handleCancelForm = useCallback(() => {
    setEditingTernero(null);
    setView("partero-dashboard");
  }, [setView]);

  const handleViewDetail = useCallback(
    (t: Ternero) => {
      setSelected(t);
      setView("vet-detail");
    },
    [setSelected, setView]
  );

  return {
    // State
    editingTernero,
    setEditingTernero,
    offline,
    syncing,
    ingresoPesoModal,
    setIngresoPesoModal,

    // Derived data
    mine,
    listos,
    enRevision,
    noListos,
    ingresados,
    parteroTerneros,

    // Handlers
    toggleOffline,
    parteroMarkAsListo,
    handleFormSave,
    handleEdit,
    handleCancelForm,
    handleViewDetail,
  };
}
