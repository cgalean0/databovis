import { useState } from "react";

export function useNavigation() {
  const [vetArea, setVetArea] = useState<
    "guachera" | "historial-clinico" | "clinica" | "alertas" | "reportes"
  >("guachera");
  const [adminArea, setAdminArea] = useState<
    "dashboard" | "preparto" | "guachera" | "feedlot" | "tambo"
  >("dashboard");
  const [guacheraView, setGuacheraView] = useState<
    "panel" | "gestion-etapas" | "litros" | "exportar"
  >("panel");
  const [guacheraOverviewView, setGuacheraOverviewView] = useState<
    "etapa" | "semana"
  >("etapa");
  const [adminChartPeriod, setAdminChartPeriod] = useState<
    "mensual" | "6-meses" | "anual"
  >("mensual");
  const [adminGuacheraExport, setAdminGuacheraExport] = useState(false);

  return {
    vetArea,
    setVetArea,
    adminArea,
    setAdminArea,
    guacheraView,
    setGuacheraView,
    guacheraOverviewView,
    setGuacheraOverviewView,
    adminChartPeriod,
    setAdminChartPeriod,
    adminGuacheraExport,
    setAdminGuacheraExport,
  };
}
