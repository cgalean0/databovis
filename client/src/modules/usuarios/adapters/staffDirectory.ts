import type { AreaCode, Rol, StaffDirectory, StaffUser } from "../domain/types.ts";
import { SEED_STAFF } from "../data/seed.ts";

interface UserDto {
  email: string;
  name: string;
  role: Rol;
  areas: AreaCode[];
}

type Fetcher = (url: string) => Promise<Response>;

const AREA_ORDER: AreaCode[] = ["PREPARTO", "GUACHERA", "RECRIA", "FARMACIA", "ADMINISTRACION"];

/**
 * Online demo only: `VITE_DEMO_AREAS=PREPARTO,GUACHERA` at build time hides the
 * users of any other area from the switcher. Unset (the default) shows everyone.
 * It is not a security control: the API still answers for every module.
 */
export function visibleStaff(
  users: StaffUser[],
  demoAreas: string | undefined = import.meta.env?.VITE_DEMO_AREAS,
): StaffUser[] {
  const allowed = (demoAreas ?? "").split(",").map((a) => a.trim()).filter(Boolean);
  if (allowed.length === 0) return users;
  const visible = users.filter((u) => u.areas.length > 0 && u.areas.every((a) => allowed.includes(a)));
  return visible.length > 0 ? visible : users;
}

function toStaffUser(dto: UserDto): StaffUser {
  return {
    email: dto.email,
    nombre: dto.name,
    rol: dto.role,
    // The server returns a set; keep the catalog order so labels are stable.
    areas: AREA_ORDER.filter((a) => dto.areas.includes(a)),
  };
}

/**
 * Loads the staff directory from `GET /api/v1/users` (spec 020, D-05). Any
 * network or HTTP failure falls back to the local seed instead of blocking
 * the app: the user switcher must always have someone to pick.
 */
export async function loadStaff(fetcher: Fetcher = (url) => fetch(url)): Promise<StaffDirectory> {
  try {
    const response = await fetcher("/api/v1/users");
    if (!response.ok) return { users: visibleStaff(SEED_STAFF), source: "seed" };
    const body = (await response.json()) as UserDto[];
    if (!Array.isArray(body) || body.length === 0) return { users: visibleStaff(SEED_STAFF), source: "seed" };
    return { users: visibleStaff(body.map(toStaffUser)), source: "server" };
  } catch {
    return { users: visibleStaff(SEED_STAFF), source: "seed" };
  }
}
