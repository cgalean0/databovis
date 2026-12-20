import { useState } from "react";
import type { Rol, Usuario, View } from "../types/ternero";
import { USUARIOS } from "../data/seed";

const ROLE_TO_VIEW: Record<Rol, View> = {
  PARTERO: "partero-dashboard",
  VETERINARIO: "vet-dashboard",
  ADMIN: "admin-dashboard",
  ENCARGADO_FARMACIA: "farmacia-dashboard",
};

const DEFAULT_ROLE: Rol = "PARTERO";

function findUserByRole(rol: Rol): Usuario {
  const user = Object.values(USUARIOS).find((u) => u.rol === rol);
  // Every role is seeded; the guard keeps the type honest.
  if (!user) throw new Error(`No seed user for role ${rol}`);
  return user;
}

export function useAuth() {
  // Login disabled for the MVP: the app starts with an active user per role
  // and switches between them from the role header, without credentials.
  const [currentUser, setCurrentUser] = useState<Usuario>(() =>
    findUserByRole(DEFAULT_ROLE)
  );
  const [view, setView] = useState<View>(ROLE_TO_VIEW[DEFAULT_ROLE]);

  function switchRole(rol: Rol) {
    setCurrentUser(findUserByRole(rol));
    setView(ROLE_TO_VIEW[rol]);
  }

  return {
    currentUser,
    view,
    setView,
    switchRole,
  };
}
