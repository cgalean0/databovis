import { Home, Heart, Plus, Milk, MoreHorizontal } from "lucide-react";

export type VetTab = "guachera" | "animales" | "clinica" | "leche" | "mas";

interface VetBottomNavProps {
  activeTab: VetTab;
  onSelect: (tab: VetTab) => void;
  onOpenMore?: () => void;
}

const TABS: { id: VetTab; label: string; Icon: typeof Home }[] = [
  { id: "guachera", label: "Guachera", Icon: Home },
  { id: "animales", label: "Animales", Icon: Heart },
  { id: "clinica", label: "Clinica", Icon: Plus },
  { id: "leche", label: "Leche", Icon: Milk },
  { id: "mas", label: "Más", Icon: MoreHorizontal },
];

export function VetBottomNav({
  activeTab,
  onSelect,
  onOpenMore,
}: VetBottomNavProps) {
  return (
    <nav
      aria-label="Navegación veterinario"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#18240e] bg-[#223314] text-[#f3efe4] md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <li key={id} className="relative flex">
              {isActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#d8d1b8]"
                />
              )}
              <button
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (id === "mas" && onOpenMore) {
                    onOpenMore();
                    return;
                  }
                  onSelect(id);
                }}
                className={`flex min-h-[60px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold tracking-tight transition-colors ${
                  isActive
                    ? "bg-[#2b3f19] text-[#fbf8f1]"
                    : "text-[#d5d0c0]/80 hover:text-[#fbf8f1]"
                }`}
              >
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.25 : 1.8}
                  className="shrink-0"
                />
                <span className="truncate">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
