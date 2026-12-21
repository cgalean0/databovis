import { useState } from "react";
import { ApiRequestError, getCalf, registerCalf, registerPrepartoDeath, updateCalf, type CalfResponse } from "../../../api/calves";
import DeathFormModal from "../../../app/components/DeathFormModal";
import { useDeathRegistration } from "../../../hooks/useDeathRegistration";
import type { Ternero, Usuario, View } from "../../../types";
import { usePrePartoArea } from "../hooks/usePrePartoArea";
import { usePrePartoState } from "../hooks/usePrePartoState";
import type { PrePartoFormData } from "../components/PrePartoForm";
import ParteroDashboard from "./ParteroDashboard";
import ParteroForm from "./ParteroForm";
import ParteroCalfDetail from "./ParteroCalfDetail";
import { toUpdateRequest, type FormValues } from "../domain/calfForm.ts";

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
  // Feature 025: the calf whose screen is open, the record being edited and a reload trigger.
  const [detail, setDetail] = useState<Ternero | null>(null);
  const [editing, setEditing] = useState<CalfResponse | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const preParto = usePrePartoState({
    serverTerneros: area.terneros,
    setServerTerneros: area.setTerneros,
    pendingTerneros: area.pendingTerneros,
    setPendingTerneros: area.setPendingTerneros,
    currentUser,
    setView,
    setSelected: area.setSelected,
    onLeftPreparto: area.refresh,
  });

  const death = useDeathRegistration({
    performedBy: currentUser.email,
    register: registerPrepartoDeath,
    onRegistered: async () => {
      await area.refresh();
      // A dead calf has no screen to come back to.
      setDetail(null);
    },
  });

  async function openEdit(t: Ternero) {
    setNotice(null);
    try {
      setSaveError(null);
      setEditing(await getCalf(t.id));
    } catch (error) {
      setNotice(error instanceof ApiRequestError ? error.message : "No se pudo cargar el ternero. Revisá la conexión.");
    }
  }

  async function handleUpdate(values: FormValues) {
    if (!editing) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateCalf(editing.id, toUpdateRequest(values, editing, currentUser.email));
      await area.refresh();
      setEditing(null);
      setReloadKey((k) => k + 1);
    } catch (error) {
      setSaveError(
        error instanceof ApiRequestError ? error.message : "No se pudo conectar con el servidor.",
      );
      // The calf left preparto meanwhile: reload so the list stops offering actions on it.
      if (error instanceof ApiRequestError && error.status === 409) await area.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function markListoFromDetail(id: string) {
    await preParto.parteroMarkAsListo(id);
    setReloadKey((k) => k + 1);
  }

  const deathModal = death.deathTarget ? (
    <DeathFormModal
      ternero={death.deathTarget}
      saving={death.savingDeath}
      error={death.deathError}
      onConfirm={death.confirmDeath}
      onCancel={() => {
        // A refused death (the calf already left preparto) leaves a stale card: reload the list.
        if (death.deathError) void area.refresh();
        death.cancelDeath();
      }}
    />
  ) : null;

  if (editing) {
    return (
      <ParteroForm
        editingTernero={null}
        initial={editing}
        offline={preParto.offline}
        submitting={saving}
        submitError={saveError}
        onSave={() => undefined}
        onUpdate={handleUpdate}
        onCancel={() => {
          setSaveError(null);
          setEditing(null);
        }}
      />
    );
  }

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

  if (detail) {
    // Show the list's latest copy (e.g. LISTO after marking it from this screen).
    const current = preParto.mine.find((t) => t.id === detail.id) ?? detail;
    return (
      <>
        <ParteroCalfDetail
          ternero={current}
          reloadKey={reloadKey}
          onBack={() => setDetail(null)}
          onEdit={(calf) => {
            setSaveError(null);
            setEditing(calf);
          }}
          onMarkListo={markListoFromDetail}
          onRequestDeath={death.openDeathForm}
        />
        {deathModal}
      </>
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
        onOpenCalf={(t) => {
          setNotice(null);
          setDetail(t);
        }}
        onEditCalf={(t) => void openEdit(t)}
        notice={notice}
      />
      {deathModal}
    </>
  );
}
