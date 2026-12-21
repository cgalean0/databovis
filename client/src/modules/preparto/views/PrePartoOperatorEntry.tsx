import { useState } from "react";
import { ApiRequestError, registerCalf } from "../../../api/calves";
import DeathFormModal from "../../../app/components/DeathFormModal";
import { useDeathRegistration } from "../../../hooks/useDeathRegistration";
import type { Usuario, View } from "../../../types";
import { usePrePartoArea } from "../hooks/usePrePartoArea";
import { usePrePartoState } from "../hooks/usePrePartoState";
import type { PrePartoFormData } from "../components/PrePartoForm";
import ParteroDashboard from "./ParteroDashboard";
import ParteroForm from "./ParteroForm";

interface PrePartoOperatorEntryProps {
  currentUser: Usuario;
  /** "partero-form" opens the registration form; anything else the dashboard. */
  view: View;
  setView: (v: View) => void;
  onSwitchUser: (email: string) => void;
}

/** Operator (partero) entry of the Pre-parto area: calf list, registration form and death flow. */
export default function PrePartoOperatorEntry({
  currentUser,
  view,
  setView,
  onSwitchUser,
}: PrePartoOperatorEntryProps) {
  const area = usePrePartoArea();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const preParto = usePrePartoState({
    serverTerneros: area.terneros,
    setServerTerneros: area.setTerneros,
    pendingTerneros: area.pendingTerneros,
    setPendingTerneros: area.setPendingTerneros,
    currentUser,
    setView,
    setSelected: area.setSelected,
  });

  const death = useDeathRegistration({
    performedBy: currentUser.email,
    onRegistered: area.refresh,
  });

  async function handleSave(data: PrePartoFormData) {
    setSaving(true);
    setSaveError(null);
    try {
      await registerCalf({ ...data, createdBy: currentUser.email });
      await area.refresh();
      setView("partero-dashboard");
    } catch (error) {
      setSaveError(
        error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (view === "partero-form") {
    return (
      <ParteroForm
        editingTernero={preParto.editingTernero}
        offline={preParto.offline}
        submitting={saving}
        submitError={saveError}
        onSave={handleSave}
        onCancel={() => {
          setSaveError(null);
          preParto.handleCancelForm();
        }}
      />
    );
  }

  return (
    <>
      <ParteroDashboard
        currentUser={currentUser}
        mine={preParto.mine}
        pendingTerneros={area.pendingTerneros}
        offline={preParto.offline}
        syncing={preParto.syncing}
        onToggleOffline={preParto.toggleOffline}
        onSwitchUser={onSwitchUser}
        onMarkAsListo={preParto.parteroMarkAsListo}
        onNewTernero={() => setView("partero-form")}
        onRequestDeath={death.openDeathForm}
      />
      {death.deathTarget ? (
        <DeathFormModal
          ternero={death.deathTarget}
          saving={death.savingDeath}
          error={death.deathError}
          onConfirm={death.confirmDeath}
          onCancel={death.cancelDeath}
        />
      ) : null}
    </>
  );
}
