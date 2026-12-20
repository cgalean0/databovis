import type { AreaCode, Rol, StaffUser, View } from "./types.ts";

export const AREA_LABELS: Record<AreaCode, string> = {
  PREPARTO: "Preparto",
  GUACHERA: "Guachera",
  RECRIA: "Recría",
  FARMACIA: "Farmacia",
  ADMINISTRACION: "Administración",
};

export const ROLE_LABELS: Record<Rol, string> = {
  PARTERO: "Partero",
  PEON_GUACHERA: "Peón de guachera",
  OPERARIO_RECRIA: "Operario de recría",
  VETERINARIO: "Veterinario",
  ADMIN: "Administrador",
  ENCARGADO_FARMACIA: "Farmacia",
};

/**
 * The module a user opens (R-04). Areas whose module is not built yet
 * (guachera operators and recría, spec 020 E2/E5) open a pending-area view.
 */
export function homeViewFor(user: StaffUser): View {
  switch (user.rol) {
    case "PARTERO":
      return "partero-dashboard";
    case "ADMIN":
      return "admin-dashboard";
    case "ENCARGADO_FARMACIA":
      return "farmacia-dashboard";
    case "VETERINARIO":
      return user.areas.some((a) => a === "PREPARTO" || a === "GUACHERA")
        ? "vet-dashboard"
        : "area-pendiente";
    default:
      return "area-pendiente";
  }
}

export function staffLabel(user: StaffUser): string {
  const areas = user.areas.map((a) => AREA_LABELS[a]).join(", ");
  return `${user.nombre} — ${ROLE_LABELS[user.rol]} · ${areas}`;
}
