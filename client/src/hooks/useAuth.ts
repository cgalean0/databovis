import { useEffect, useState } from "react";
import type { View } from "../types/ternero";
import { homeViewFor, selectStaffUser, useStaff } from "../modules/usuarios";

export function useAuth() {
  // Login disabled for the MVP (spec 020, D-05): the active user is picked in
  // the user switcher from the staff directory, and each user opens the
  // module of their area.
  const { current } = useStaff();
  const [view, setView] = useState<View>(() => homeViewFor(current));

  // The directory loads asynchronously; when it swaps the active user object,
  // keep the view consistent with that user's area.
  useEffect(() => {
    setView(homeViewFor(current));
  }, [current.email, current.rol]);

  function switchUser(email: string) {
    const next = selectStaffUser(email);
    setView(homeViewFor(next));
  }

  return {
    currentUser: current,
    view,
    setView,
    switchUser,
  };
}
