import { useEffect, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { useViewportTier } from "../../hooks/useViewportTier";
import RoleSwitcher from "./RoleSwitcher";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";

interface DashboardLayoutProps {
  menuLabel: string;
  onSwitchUser: (email: string) => void;
  renderNavigation: (closeMenu: () => void) => ReactNode;
  /** Shows the burger menu below desktop. The vet layout turns it off: its bottom menu replaces it. */
  burgerMenu?: boolean;
  children: ReactNode;
}

export default function DashboardLayout({
  menuLabel,
  onSwitchUser,
  renderNavigation,
  burgerMenu = true,
  children,
}: DashboardLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const tier = useViewportTier();
  const isDesktop = tier === "desktop";

  useEffect(() => {
    if (isDesktop) setMenuOpen(false);
  }, [isDesktop]);

  const navigation = (
    <>
      <div className="px-4 py-5 border-b border-white/10 flex-shrink-0">
        <p className="font-serif text-lg text-white/90 leading-none">Databovis</p>
        <p className="font-mono text-xs tracking-widest text-white/40 uppercase mt-1">Gestiona la salud de tus animales"</p>
      </div>
      {renderNavigation(() => setMenuOpen(false))}
    </>
  );

  return (
    <div className="h-screen bg-background font-sans flex flex-col">
      <div className={isDesktop ? "contents" : "flex shrink-0 items-center bg-[#1A3010]"}>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            aria-label={`Abrir menú de ${menuLabel}`}
            className={`size-11 shrink-0 items-center justify-center text-white ${isDesktop || !burgerMenu ? "hidden" : "flex"}`}
          >
            <Menu size={22} />
          </SheetTrigger>
          <SheetContent
            side="left"
            aria-describedby={undefined}
            className="w-72 max-w-[90vw] gap-0 border-0 bg-[#1A3010] p-0 text-white [&>button]:size-11 [&>button]:top-2 [&>button]:right-2 [&>button]:grid [&>button]:place-items-center"
          >
            <SheetTitle className="sr-only">Navegación de {menuLabel}</SheetTitle>
            {navigation}
          </SheetContent>
        </Sheet>
        <div className={isDesktop ? "contents" : `min-w-0 flex-1 ${burgerMenu ? "" : "pl-3 "}max-sm:[&_span]:hidden max-sm:[&_button]:px-1 max-[380px]:[&_button]:text-[11px] max-sm:[&>nav>div]:px-0`}>
          <RoleSwitcher onChange={onSwitchUser} />
        </div>
      </div>
      <div className="flex-1 min-h-0 flex">
        {isDesktop && (
          <aside className="flex w-56 shrink-0 bg-[#1A3010] h-full sticky top-0 self-start flex-col min-h-0">
            {navigation}
          </aside>
        )}
        {children}
      </div>
    </div>
  );
}
