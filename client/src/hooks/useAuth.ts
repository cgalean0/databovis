import { useState } from "react";
import type { Usuario } from "../types/ternero";
import { USUARIOS } from "../data/seed";
import type { View } from "../types/ternero";

export function useAuth() {
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPwd, setLoginPwd] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [view, setView] = useState<View>("login");

  function login() {
    const u = USUARIOS[loginEmail];
    if (!u || u.password !== loginPwd) {
      setLoginErr("Email o contraseña incorrectos");
      return;
    }
    setCurrentUser(u);
    setLoginErr("");
    setView(
      u.rol === "PARTERO"
        ? "partero-dashboard"
        : u.rol === "VETERINARIO"
          ? "vet-dashboard"
          : "admin-dashboard"
    );
  }

  function logout() {
    setCurrentUser(null);
    setView("login");
    setLoginEmail("");
    setLoginPwd("");
  }

  return {
    currentUser,
    loginEmail,
    setLoginEmail,
    loginPwd,
    setLoginPwd,
    loginErr,
    view,
    setView,
    login,
    logout,
  };
}
