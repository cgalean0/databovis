import { useMemo } from "react";
import type { Usuario, View } from "../../../types";
import { useNavigation } from "../../../hooks/useNavigation";
import { useGuacheraArea } from "../../guachera";
import { usePrePartoArea } from "../../preparto";
import AdminDashboard from "./AdminDashboard";
import AdminReport from "./AdminReport";

interface AdminEntryProps {
  currentUser: Usuario;
  /** "admin-report" opens the PDF preview; anything else the dashboard. */
  view: View;
  setView: (v: View) => void;
  onSwitchUser: (email: string) => void;
}

/**
 * Admin entry. Admin reads both productive areas through their public module
 * APIs (Pre-parto and Guachera calf lists) and keeps its own navigation state.
 */
export default function AdminEntry({ currentUser, view, setView, onSwitchUser }: AdminEntryProps) {
  const nav = useNavigation();
  const preParto = usePrePartoArea();
  const guachera = useGuacheraArea(currentUser);
  const allTerneros = useMemo(
    () => [...preParto.terneros, ...guachera.terneros],
    [preParto.terneros, guachera.terneros],
  );

  if (view === "admin-report") {
    return <AdminReport currentUser={currentUser} setView={setView} ingresados={guachera.ingresados} egresados={guachera.egresados} />;
  }

  return (
    <AdminDashboard
      currentUser={currentUser}
      onSwitchUser={onSwitchUser}
      setView={setView}
      adminArea={nav.adminArea}
      setAdminArea={nav.setAdminArea}
      adminChartPeriod={nav.adminChartPeriod}
      setAdminChartPeriod={nav.setAdminChartPeriod}
      serverTerneros={allTerneros}
      jaulasOcupadas={guachera.jaulasOcupadas}
      jaulasCapacidad={guachera.jaulasCapacidad}
      corralesOcupados={guachera.corralesOcupados}
      corralesCapacidad={guachera.corralesCapacidad}
    />
  );
}
