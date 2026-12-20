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
    if (!response.ok) return { users: SEED_STAFF, source: "seed" };
    const body = (await response.json()) as UserDto[];
    if (!Array.isArray(body) || body.length === 0) return { users: SEED_STAFF, source: "seed" };
    return { users: body.map(toStaffUser), source: "server" };
  } catch {
    return { users: SEED_STAFF, source: "seed" };
  }
}
