import type { Usuario } from "../types/ternero";

// Auth is still a mock for the MVP (login disabled, role switch only), so the
// three role users stay hard-coded here. Animal data intentionally does NOT live
// in the client anymore: calves are loaded from the backend API.
export const USUARIOS: Record<string, Usuario> = {
  "partero@campo.com": { email: "partero@campo.com", nombre: "Ramón Sosa", rol: "PARTERO", password: "demo123" },
  "veterinario@campo.com": { email: "veterinario@campo.com", nombre: "Dr. Marcos Villalba", rol: "VETERINARIO", password: "demo123" },
  "admin@campo.com": { email: "admin@campo.com", nombre: "Santiago Peralta", rol: "ADMIN", password: "demo123" },
  "farmacia@campo.com": { email: "farmacia@campo.com", nombre: "Laura Benítez", rol: "ENCARGADO_FARMACIA", password: "demo123" },
};
