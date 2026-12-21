export type { StaffUser, StaffDirectory, AreaCode } from "./domain/types";
export { AREA_LABELS, ROLE_LABELS, homeViewFor, staffLabel, vetAreasOf } from "./domain/rules";
export { useStaff, selectStaffUser } from "./hooks/useStaff";
