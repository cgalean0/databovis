import type { AreaCode, Rol, Usuario, View } from "../../../types/ternero.ts";

export type { AreaCode, Rol, View };

/** A staff member with their areas; same shape as the shared `Usuario`. */
export type StaffUser = Usuario;

export type StaffSource = "server" | "seed";

export interface StaffDirectory {
  users: StaffUser[];
  source: StaffSource;
}
