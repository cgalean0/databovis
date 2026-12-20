import type { Rol } from "../../types";

interface RoleSwitcherProps {
  active: Rol;
  onChange: (rol: Rol) => void;
}

const ROLES: { id: Rol; label: string }[] = [
  { id: "PARTERO", label: "Partero" },
  { id: "VETERINARIO", label: "Veterinario" },
  { id: "ADMIN", label: "Administrador" },
  { id: "ENCARGADO_FARMACIA", label: "Farmacia" },
];

export default function RoleSwitcher({ active, onChange }: RoleSwitcherProps) {
  return (
    <nav
      aria-label="Cambiar de rol"
      className="flex-shrink-0 bg-[#1A3010] border-b border-white/10"
    >
      <div className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-3 py-1.5">
        <span className="mr-2 font-mono text-[11px] uppercase tracking-widest text-white/35">
          Vista
        </span>
        {ROLES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={active === id ? "page" : undefined}
            className={`tap-target shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
              active === id
                ? "bg-white/15 text-white shadow-sm"
                : "text-white/55 hover:bg-white/5 hover:text-white/85"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
