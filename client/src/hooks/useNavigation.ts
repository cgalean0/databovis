import { useState } from "react";

/** Admin navigation state. Each area module keeps its own section state inside its panel. */
export function useNavigation() {
  const [adminArea, setAdminArea] = useState<
    "dashboard" | "preparto" | "guachera" | "feedlot" | "tambo" | "costos"
  >("dashboard");
  const [adminChartPeriod, setAdminChartPeriod] = useState<
    "mensual" | "6-meses" | "anual"
  >("mensual");
  const [adminGuacheraExport, setAdminGuacheraExport] = useState(false);

  return {
    adminArea,
    setAdminArea,
    adminChartPeriod,
    setAdminChartPeriod,
    adminGuacheraExport,
    setAdminGuacheraExport,
  };
}
