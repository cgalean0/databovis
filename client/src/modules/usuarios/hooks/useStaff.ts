import { useSyncExternalStore } from "react";
import { loadStaff, visibleStaff } from "../adapters/staffDirectory";
import { SEED_STAFF } from "../data/seed";
import type { StaffDirectory, StaffUser } from "../domain/types";

// Session-wide staff directory and active user. A tiny external store so the
// user switcher, rendered deep inside every dashboard layout, reads it without
// prop drilling. There is no login (spec 020, D-05): the active user is
// whoever was picked in the switcher.

const DEFAULT_EMAIL = "partero@campo.com";

interface StaffState {
  directory: StaffDirectory;
  current: StaffUser;
}

const INITIAL_STAFF = visibleStaff(SEED_STAFF);

let state: StaffState = {
  directory: { users: INITIAL_STAFF, source: "seed" },
  current: INITIAL_STAFF.find((u) => u.email === DEFAULT_EMAIL) ?? INITIAL_STAFF[0],
};
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function setState(next: StaffState) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loading) {
    loading = loadStaff().then((directory) => {
      const current =
        directory.users.find((u) => u.email === state.current.email) ?? directory.users[0];
      setState({ directory, current });
    });
  }
  return () => listeners.delete(listener);
}

export function selectStaffUser(email: string): StaffUser {
  const next = state.directory.users.find((u) => u.email === email);
  if (!next) throw new Error(`Unknown staff user ${email}`);
  setState({ ...state, current: next });
  return next;
}

export function useStaff(): StaffState {
  return useSyncExternalStore(subscribe, () => state);
}
