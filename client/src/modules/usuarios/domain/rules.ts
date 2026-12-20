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

/** Productive areas whose vet panel exists today, in display order. */
const VET_PANEL_AREAS: readonly AreaCode[] = ["PREPARTO", "GUACHERA", "RECRIA"];

/** Areas a vet can open in the vet shell: assigned and with a built module (R-04). */
export function vetAreasOf(user: StaffUser): AreaCode[] {
  return VET_PANEL_AREAS.filter((area) => user.areas.includes(area));
}

/**
 * The module a user opens (R-04). The guachera peón opens the alert screen
 * (spec 022); roles with no module yet open a pending-area view.
 */
export function homeViewFor(user: StaffUser): View {
  switch (user.rol) {
    case "PARTERO":
      return "partero-dashboard";
    case "ADMIN":
      return "admin-dashboard";
    case "ENCARGADO_FARMACIA":
      return "farmacia-dashboard";
    case "OPERARIO_RECRIA":
      return "recria-operario";
    case "PEON_GUACHERA":
      return "guachera-peon";
    case "VETERINARIO":
      return vetAreasOf(user).length > 0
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
