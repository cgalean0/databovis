import type { StaffUser } from "../domain/types.ts";

// Mirrors the backend StaffSeeder (spec 020, D-05). Used only when the server
// is unreachable, so the pharmacy demo (localStorage) keeps working offline.
export const SEED_STAFF: StaffUser[] = [
  { email: "partero@campo.com", nombre: "Ramón Sosa", rol: "PARTERO", areas: ["PREPARTO"] },
  { email: "guachera@campo.com", nombre: "Julio Ferreyra", rol: "PEON_GUACHERA", areas: ["GUACHERA"] },
  { email: "recria@campo.com", nombre: "Pedro Gómez", rol: "OPERARIO_RECRIA", areas: ["RECRIA"] },
  {
    email: "veterinario@campo.com",
    nombre: "Dr. Marcos Villalba",
    rol: "VETERINARIO",
    areas: ["PREPARTO", "GUACHERA"],
  },
  { email: "vet.recria@campo.com", nombre: "Dra. Ana Quiroga", rol: "VETERINARIO", areas: ["RECRIA"] },
  { email: "admin@campo.com", nombre: "Santiago Peralta", rol: "ADMIN", areas: ["ADMINISTRACION"] },
  { email: "farmacia@campo.com", nombre: "Laura Benítez", rol: "ENCARGADO_FARMACIA", areas: ["FARMACIA"] },
];
