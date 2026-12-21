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
      adminGuacheraExport={nav.adminGuacheraExport}
      setAdminGuacheraExport={nav.setAdminGuacheraExport}
      serverTerneros={allTerneros}
      ingresados={guachera.ingresados}
      egresados={guachera.egresados}
      jaulasOcupadas={guachera.jaulasOcupadas}
      jaulasCapacidad={guachera.jaulasCapacidad}
      setJaulasCapacidad={guachera.setJaulasCapacidad}
      corralesOcupados={guachera.corralesOcupados}
      corralesCapacidad={guachera.corralesCapacidad}
      setCorralesCapacidad={guachera.setCorralesCapacidad}
      corralesTernerosPorGrupo={guachera.corralesTernerosPorGrupo}
      setCorralesTernerosPorGrupo={guachera.setCorralesTernerosPorGrupo}
      exportarDeslechado={guachera.exportarDeslechado}
      exportarTodosDeslechados={guachera.exportarTodosDeslechados}
      handleImport={guachera.handleImport}
      importedData={guachera.importedData}
      setImportedData={guachera.setImportedData}
      importError={guachera.importError}
      setImportError={guachera.setImportError}
    />
  );
}
