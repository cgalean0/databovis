import { useState, type ReactNode } from "react";
import { AlertTriangle, Cross, Fence, ListChecks, LogOut, PackagePlus, PawPrint, Pill, Stethoscope } from "lucide-react";
import VetLayout, { type VetNavItem } from "../../../app/components/VetLayout";
import DeathFormModal from "../../../app/components/DeathFormModal";
import { useDeathRegistration } from "../../../hooks/useDeathRegistration";
import type { Usuario } from "../../../types";
import { animalNumber } from "../../../utils/ids";
import { AlertInbox, useOpenAlerts } from "../../alertas";
import { VetPharmacyOrders } from "../../farmacia";
import { TodayTreatmentsCard, TodayTreatmentsView } from "../../tratamientos";
import { registerRecriaDeath } from "../adapters/recriaApi.ts";
import AnimalsSection from "../components/AnimalsSection";
import LiveMessage from "../components/LiveMessage";
import ArrivalGroups from "../components/ArrivalGroups";
import PensSection from "../components/PensSection";
import SanidadSection from "../components/SanidadSection";
import RecriaExitDialog from "../components/RecriaExitDialog";
import type { RecriaCalf } from "../domain/types.ts";
import { usePens } from "../hooks/usePens";
import { useRecriaArea } from "../hooks/useRecriaArea";

type RecriaSection = "alertas" | "listos" | "tratamientos-hoy" | "animales" | "corrales" | "sanidad" | "farmacia";

const ACTION =
  "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

interface RecriaVetPanelProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
  /** Area selector provided by the vet shell when the vet has several areas. */
  areaSelector?: ReactNode;
}

/** Vet panel of the Recría area: ready to admit, animals with weighings, death and exit. */
export default function RecriaVetPanel({ currentUser, onSwitchUser, areaSelector }: RecriaVetPanelProps) {
  const [section, setSection] = useState<RecriaSection>("listos");
  const [message, setMessage] = useState<string | null>(null);
  const [exiting, setExiting] = useState<RecriaCalf | null>(null);

  const area = useRecriaArea();
  const { refresh } = area;
  const alerts = useOpenAlerts("RECRIA");
  const refreshAlerts = alerts.refresh;
  const pens = usePens();
  const refreshPens = pens.refresh;

  const death = useDeathRegistration<RecriaCalf>({
    performedBy: currentUser.email,
    register: registerRecriaDeath,
    onRegistered: async () => {
      await Promise.all([refresh(), refreshPens()]);
      setMessage("Baja registrada.");
    },
  });

  const navItems: VetNavItem[] = [
    { id: "alertas", label: "Alertas", icon: AlertTriangle, count: alerts.alerts.length },
    { id: "listos", label: "Listos para ingresar", shortLabel: "Ingresos", icon: PackagePlus, count: area.ready.length },
    { id: "tratamientos-hoy", label: "Tratamientos de hoy", shortLabel: "Hoy", icon: ListChecks },
    { id: "animales", label: "Animales", icon: PawPrint, count: area.animals.length },
    { id: "corrales", label: "Corrales", icon: Fence, count: pens.pens.length || undefined },
    { id: "sanidad", label: "Sanidad", icon: Stethoscope },
    { id: "farmacia", label: "Farmacia", icon: Pill },
  ];

  const sidebarSummary = (
    <>
      <p className="mb-2 px-1 font-mono text-[11px] uppercase tracking-widest text-white/30">Recría</p>
      <div className="flex items-center justify-between px-1">
        <span className="text-xs text-white/50">Animales en recría</span>
        <span className="font-mono text-sm font-bold text-blue-400">{area.animals.length}</span>
      </div>
    </>
  );

  // Calf opened from an alert's "Ir al animal"; plain navigation clears it.
  const [focusCalfId, setFocusCalfId] = useState<string | null>(null);

  function select(id: string) {
    setMessage(null);
    setFocusCalfId(null);
    setSection(id as RecriaSection);
  }

  async function handleExited(calf: RecriaCalf, destinationLabel: string) {
    await Promise.all([refresh(), refreshPens()]);
    setExiting(null);
    setMessage(`${animalNumber(calf)} egresó a ${destinationLabel}.`);
  }

  return (
    <>
      <VetLayout
        menuLabel="veterinaria"
        panelTitle="Panel Veterinario"
        userName={currentUser.nombre}
        navItems={navItems}
        bottomItemIds={["alertas", "listos", "tratamientos-hoy", "animales", "sanidad"]}
        activeId={section}
        onSelect={select}
        onSwitchUser={onSwitchUser}
        areaSelector={areaSelector}
        sidebarSummary={sidebarSummary}
      >
        <div className="mx-auto max-w-5xl">
          <LiveMessage message={message} />

          {section === "alertas" ? (
            <AlertInbox
              alerts={alerts.alerts}
              loading={alerts.loading}
              loaded={alerts.loaded}
              error={alerts.error}
              onRetry={refreshAlerts}
              performedBy={currentUser.email}
              onChanged={async (text) => {
                await refreshAlerts();
                setMessage(text);
              }}
              onGoToAnimal={(alert) => {
                select("animales");
                setFocusCalfId(alert.calfId);
              }}
            />
          ) : section === "tratamientos-hoy" ? (
            <TodayTreatmentsView area="RECRIA" performedBy={currentUser.email} />
          ) : section === "listos" ? (
            <section aria-labelledby="recria-ready-title">
              <TodayTreatmentsCard
                area="RECRIA"
                performedBy={currentUser.email}
                onSeeAll={() => select("tratamientos-hoy")}
              />
              <h2 id="recria-ready-title" className="mb-3 font-serif text-xl text-foreground">
                Listos para ingresar
              </h2>
              {area.error ? (
                <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {area.error}
                </p>
              ) : null}
              <ArrivalGroups
                pens={pens.pens}
                performedBy={currentUser.email}
                onReceived={async (text) => {
                  await Promise.all([refresh(), refreshPens()]);
                  setMessage(text);
                }}
              />
            </section>
          ) : section === "corrales" ? (
            <PensSection
              pens={pens.pens}
              diets={pens.diets}
              animals={area.animals}
              loading={pens.loading}
              error={pens.error}
              performedBy={currentUser.email}
              onChanged={async (text) => {
                await refreshPens();
                setMessage(text);
              }}
            />
          ) : section === "sanidad" ? (
            <SanidadSection
              animals={area.animals}
              loading={area.loading}
              error={area.error}
              responsable={currentUser.email}
              onMessage={setMessage}
            />
          ) : section === "farmacia" ? (
            <VetPharmacyOrders
              defaultArea="RECRIA"
              user={{ email: currentUser.email, nombre: currentUser.nombre, rol: "VETERINARIO", areas: currentUser.areas }}
            />
          ) : (
            <AnimalsSection
              initialSelectedId={focusCalfId}
              animals={area.animals}
              loading={area.loading}
              error={area.error}
              performedBy={currentUser.email}
              onWeighed={async (text) => {
                await refresh();
                setMessage(text);
              }}
              pens={pens.pens}
              onMoved={async (text) => {
                await Promise.all([refresh(), refreshPens()]);
                setMessage(text);
              }}
              renderActions={(calf) => (
                <>
                  <button
                    type="button"
                    onClick={() => death.openDeathForm(calf)}
                    className={`${ACTION} border-red-200 text-red-700 hover:bg-red-50`}
                  >
                    <Cross size={15} aria-hidden="true" />
                    Registrar baja
                  </button>
                  <button
                    type="button"
                    onClick={() => setExiting(calf)}
                    className={`${ACTION} border-border text-foreground hover:bg-muted`}
                  >
                    <LogOut size={15} aria-hidden="true" />
                    Egresar
                  </button>
                </>
              )}
            />
          )}
        </div>
      </VetLayout>

      {exiting ? (
        <RecriaExitDialog
          calf={exiting}
          performedBy={currentUser.email}
          onExited={handleExited}
          onCancel={() => setExiting(null)}
        />
      ) : null}
      {death.deathTarget ? (
        <DeathFormModal
          ternero={{
            id: death.deathTarget.id,
            senasaId: death.deathTarget.senasaId,
            caravana: death.deathTarget.caravana ?? undefined,
          }}
          saving={death.savingDeath}
          error={death.deathError}
          onConfirm={death.confirmDeath}
          onCancel={death.cancelDeath}
        />
      ) : null}
    </>
  );
}
