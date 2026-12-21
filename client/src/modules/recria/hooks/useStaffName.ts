import { useCallback } from "react";
import { useStaff } from "../../usuarios";

/** Resolves a staff email to the person's name for history tables; falls back to the email. */
export function useStaffName(): (email: string) => string {
  const { directory } = useStaff();
  return useCallback(
    (email: string) => directory.users.find((u) => u.email === email)?.nombre ?? email,
    [directory],
  );
}
