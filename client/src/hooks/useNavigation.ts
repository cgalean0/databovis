import { useState } from "react";

/** Sections of the admin menu. Guachera, Feedlot and Tambo left it: they were placeholders or duplicated the Guachera module. */
export type AdminArea = "dashboard" | "preparto" | "costos";

/** Admin navigation state. Each area module keeps its own section state inside its panel. */
export function useNavigation() {
  const [adminArea, setAdminArea] = useState<AdminArea>("dashboard");
  const [adminChartPeriod, setAdminChartPeriod] = useState<
    "mensual" | "6-meses" | "anual"
  >("mensual");

  return {
    adminArea,
    setAdminArea,
    adminChartPeriod,
    setAdminChartPeriod,
  };
}
