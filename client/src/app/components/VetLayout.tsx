import { useState, type ReactNode } from "react";
import { MoreHorizontal, ShieldCheck, X, type LucideIcon } from "lucide-react";
import DashboardLayout from "./DashboardLayout";
import { useViewportTier } from "../../hooks/useViewportTier";
import { vetMenus } from "./vetMenus";

export interface VetNavItem {
  id: string;
  label: string;
  /** Shorter text for the bottom tab when the label does not fit (e.g. "Ingresos"). */
  shortLabel?: string;
  icon: LucideIcon;
  count?: number | null;
  /** Not built yet: shown disabled with a "Pronto" tag. */
  coming?: boolean;
}

interface VetLayoutProps {
  /** Accessible name of the navigation drawer, e.g. "veterinaria". */
  menuLabel: string;
  /** Heading above the sidebar entries, e.g. "Panel Veterinario". */
  panelTitle: string;
  userName: string;
  navItems: VetNavItem[];
  /** Entries pinned to the mobile bottom bar; the rest go in the "Más" sheet. */
  bottomItemIds: string[];
  activeId: string;
  onSelect: (id: string) => void;
  onSwitchUser: (email: string) => void;
  /** Area selector rendered above the content (vets with several areas). */
  areaSelector?: ReactNode;
  /** Optional block shown at the bottom of the sidebar. */
  sidebarSummary?: ReactNode;
  /** Content owns its scroll area (no padded <main> wrapper). */
  fullBleed?: boolean;
  children: ReactNode;
}

interface SidebarItemProps {
  item: VetNavItem;
  active: boolean;
  onPick: () => void;
}

function SidebarItem({ item, active, onPick }: SidebarItemProps) {
  const { label, icon: Icon, count, coming } = item;
  const tone = coming
    ? "text-white/30 cursor-not-allowed"
    : active
      ? "bg-accent/20 text-accent-foreground shadow-sm"
      : "text-white/60 hover:text-white/90 hover:bg-white/5";
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onPick}
      disabled={coming}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${tone}`}
    >
      <Icon size={16} aria-hidden="true" />
      <span className="flex-1 text-left">{label}</span>
      {count != null ? (
        <span className={`text-xs font-mono font-bold ${coming ? "text-white/20" : "text-white/50"}`}>
          {count}
        </span>
      ) : null}
      {coming ? (
        <span className="text-[10px] font-mono tracking-widest text-amber-600/60 uppercase">
          Pronto
        </span>
      ) : null}
    </button>
  );
}

interface BottomTabProps {
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  active: boolean;
  onPick: () => void;
}

function BottomTab({ label, shortLabel, icon: Icon, active, onPick }: BottomTabProps) {
  return (
    <li className="relative flex">
      {active ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#d8d1b8]"
        />
      ) : null}
      <button
        type="button"
        aria-current={active ? "page" : undefined}
        aria-label={shortLabel ? label : undefined}
        onClick={onPick}
        className={`flex min-h-[60px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors touch-manipulation focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#d8d1b8] ${
          active ? "bg-[#2b3f19] text-[#fbf8f1]" : "text-[#d5d0c0]/80 hover:text-[#fbf8f1]"
        }`}
      >
        <Icon size={18} strokeWidth={active ? 2.25 : 1.8} aria-hidden="true" />
        <span className="block max-w-full truncate">{shortLabel ?? label}</span>
      </button>
    </li>
  );
}

export default function VetLayout({
  menuLabel,
  panelTitle,
  userName,
  navItems,
  bottomItemIds,
  activeId,
  onSelect,
  onSwitchUser,
  areaSelector,
  sidebarSummary,
  fullBleed = false,
  children,
}: VetLayoutProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  // Below desktop the bottom menu is the only menu (feature 026 S11).
  const menus = vetMenus(useViewportTier());
  const bottomItems = navItems.filter((i) => bottomItemIds.includes(i.id));
  const moreItems = navItems.filter((i) => !bottomItemIds.includes(i.id));
  const isMoreActive = moreItems.some((i) => i.id === activeId);
  const moreHighlighted = isMoreActive || moreOpen;
  const columns = bottomItems.length + (moreItems.length > 0 ? 1 : 0);

  const renderNavigation = (closeMenu: () => void) => (
    <>
      <nav aria-label={panelTitle} className="flex-1 overflow-y-auto min-h-0 p-3 space-y-0.5">
        <p className="font-mono text-[11px] tracking-widest text-white/30 uppercase mb-1.5 px-3">
          {panelTitle}
        </p>
        {navItems.map((item) => (
          <SidebarItem
            key={item.id}
            item={item}
            active={activeId === item.id}
            onPick={() => {
              closeMenu();
              onSelect(item.id);
            }}
          />
        ))}
      </nav>
      {sidebarSummary ? (
        <div className="px-4 py-3 border-t border-white/10 flex-shrink-0">{sidebarSummary}</div>
      ) : null}
      <div className="px-4 py-3.5 border-t border-white/10 flex-shrink-0">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5">
          <ShieldCheck size={13} className="text-white/50" aria-hidden="true" />
          <span className="text-xs text-white/70">{userName}</span>
        </div>
      </div>
    </>
  );

  return (
    <DashboardLayout
      menuLabel={menuLabel}
      onSwitchUser={onSwitchUser}
      renderNavigation={renderNavigation}
      burgerMenu={menus.burger}
    >
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {areaSelector}
        {fullBleed ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden pb-[calc(var(--vet-bottom-nav-height,60px)+env(safe-area-inset-bottom,0px))] xl:pb-0">
            {children}
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-[calc(var(--vet-bottom-nav-height,60px)+env(safe-area-inset-bottom,0px)+16px)] xl:pb-6 scroll-pb-24">
            {children}
          </main>
        )}
      </div>

      {moreOpen ? (
        <div className="fixed inset-0 z-50 xl:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <div
            role="dialog"
            aria-label="Más opciones"
            className="absolute inset-x-0 overscroll-contain rounded-t-2xl border-t border-[#dfd8c7] bg-[#fbf8f1] p-4 shadow-lg"
            style={{
              bottom: "calc(var(--vet-bottom-nav-height) + env(safe-area-inset-bottom, 0px))",
            }}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-[#6f695b]">
                Más opciones
              </span>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-1 text-[#5e584a] hover:bg-[#ece6d5] focus-visible:outline-2 focus-visible:outline-[#5e584a]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1">
              {moreItems.map(({ id, label, icon: Icon, coming }) =>
                coming ? (
                  <button
                    key={id}
                    type="button"
                    disabled
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-[#6f695b]/60"
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={16} aria-hidden="true" />
                      {label}
                    </span>
                    <span className="font-mono text-[10px] uppercase">Pronto</span>
                  </button>
                ) : (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onSelect(id);
                      setMoreOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1e1b15] hover:bg-[#efe9d8] touch-manipulation focus-visible:outline-2 focus-visible:outline-[#5e584a]"
                  >
                    <Icon size={16} aria-hidden="true" />
                    {label}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Navegación veterinario"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#18240e] bg-[#223314] text-[#f3efe4] xl:hidden"
        style={{
          height: "calc(var(--vet-bottom-nav-height) + env(safe-area-inset-bottom, 0px))",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        <ul className="grid h-full" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {bottomItems.map(({ id, label, shortLabel, icon }) => (
            <BottomTab
              key={id}
              label={label}
              shortLabel={shortLabel}
              icon={icon}
              active={activeId === id}
              onPick={() => {
                setMoreOpen(false);
                onSelect(id);
              }}
            />
          ))}
          {moreItems.length > 0 ? (
            <BottomTab
              label="Más"
              icon={MoreHorizontal}
              active={moreHighlighted}
              onPick={() => setMoreOpen((v) => !v)}
            />
          ) : null}
        </ul>
      </nav>
    </DashboardLayout>
  );
}
