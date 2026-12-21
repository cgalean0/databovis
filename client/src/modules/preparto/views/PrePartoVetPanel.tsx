import { useMemo, useState, type ReactNode } from "react";
import { Baby, ListChecks, Pill } from "lucide-react";
import type { Ternero, Usuario } from "../../../types";
import VetLayout, { type VetNavItem } from "../../../app/components/VetLayout";
import { VetPharmacyOrders } from "../../farmacia";
import { TodayTreatmentsCard, TodayTreatmentsView } from "../../tratamientos";
import { usePrePartoArea } from "../hooks/usePrePartoArea";
import VetIngresos from "./VetIngresos";
import VetDetail from "./VetDetail";

type PrePartoSection = "ingresos" | "tratamientos-hoy" | "farmacia";

const BOTTOM_ITEMS: string[] = ["ingresos", "tratamientos-hoy", "farmacia"];

const withState = (terneros: Ternero[], state: Ternero["estadoPreparto"]) =>
  terneros.filter((t) => t.estadoPreparto === state);

interface PrePartoVetPanelProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
  /** Area selector provided by the vet shell when the vet has several areas. */
  areaSelector?: ReactNode;
}

/**
 * Vet panel of the Pre-parto area: calves by state, the ones the partero marked
 * ready (they are admitted from the Guachera panel, R-08) and Pre-parto pharmacy orders.
 */
export default function PrePartoVetPanel({
  currentUser,
  onSwitchUser,
  areaSelector,
}: PrePartoVetPanelProps) {
  const [section, setSection] = useState<PrePartoSection>("ingresos");
  const { terneros, selected, setSelected } = usePrePartoArea();

  const groups = useMemo(
    () => ({
      listos: withState(terneros, "LISTO"),
      enRevision: withState(terneros, "EN_REVISION"),
      noListos: withState(terneros, "NO_LISTO"),
      ingresados: withState(terneros, "INGRESADO"),
    }),
    [terneros],
  );

  const navItems: VetNavItem[] = [
    { id: "ingresos", label: "Preparto", icon: Baby, count: groups.listos.length },
    { id: "tratamientos-hoy", label: "Tratamientos de hoy", icon: ListChecks },
    { id: "farmacia", label: "Farmacia", icon: Pill },
  ];

  if (selected) {
    return <VetDetail selected={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <VetLayout
      menuLabel="veterinaria de preparto"
      panelTitle="Panel Veterinario"
      userName={currentUser.nombre}
      navItems={navItems}
      bottomItemIds={BOTTOM_ITEMS}
      activeId={section}
      onSelect={(id) => setSection(id as PrePartoSection)}
      onSwitchUser={onSwitchUser}
      areaSelector={areaSelector}
    >
      {section === "ingresos" ? (
        <>
          <TodayTreatmentsCard
            area="PREPARTO"
            performedBy={currentUser.email}
            onSeeAll={() => setSection("tratamientos-hoy")}
          />
          <VetIngresos
            listos={groups.listos}
            enRevision={groups.enRevision}
            noListos={groups.noListos}
            ingresados={groups.ingresados}
            serverTernerosCount={terneros.length}
            onViewDetail={setSelected}
          />
        </>
      ) : section === "tratamientos-hoy" ? (
        <TodayTreatmentsView area="PREPARTO" performedBy={currentUser.email} />
      ) : (
        <VetPharmacyOrders
          defaultArea="PREPARTO"
          user={{ email: currentUser.email, nombre: currentUser.nombre, rol: "VETERINARIO", areas: currentUser.areas }}
        />
      )}
    </VetLayout>
  );
}
