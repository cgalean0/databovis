import { staffLabel, useStaff } from "../../modules/usuarios";

interface RoleSwitcherProps {
  onChange: (email: string) => void;
}

/**
 * Mock user switcher (spec 020, D-05): there is no login yet, so any staff
 * member from the directory can be picked. Each user opens their area.
 */
export default function RoleSwitcher({ onChange }: RoleSwitcherProps) {
  const { directory, current } = useStaff();
  return (
    <nav aria-label="Cambiar de usuario" className="flex-shrink-0 bg-[#1A3010] border-b border-white/10">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-1.5">
        <label
          htmlFor="staff-switcher"
          className="shrink-0 font-mono text-[11px] uppercase tracking-widest text-white/35"
        >
          Usuario
        </label>
        <select
          id="staff-switcher"
          value={current.email}
          onChange={(e) => onChange(e.target.value)}
          className="tap-target min-w-0 flex-1 truncate rounded-md border border-white/15 bg-white/10 px-2 py-1.5 text-xs font-semibold text-white sm:flex-none [&>option]:text-foreground"
        >
          {directory.users.map((u) => (
            <option key={u.email} value={u.email}>
              {staffLabel(u)}
            </option>
          ))}
        </select>
        {directory.source === "seed" && (
          <span className="hidden shrink-0 text-[11px] text-white/45 sm:inline">Sin servidor: usuarios locales</span>
        )}
      </div>
    </nav>
  );
}
