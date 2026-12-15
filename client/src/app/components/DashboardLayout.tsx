import { useEffect, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import type { Rol } from "../../types";
import RoleSwitcher from "./RoleSwitcher";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";

interface DashboardLayoutProps {
  role: Rol;
  menuLabel: string;
  onSwitchRole: (role: Rol) => void;
  renderNavigation: (closeMenu: () => void) => ReactNode;
  children: ReactNode;
}

export default function DashboardLayout({
  role,
  menuLabel,
  onSwitchRole,
  renderNavigation,
  children,
}: DashboardLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 80rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  const navigation = (
    <>
      <div className="px-4 py-5 border-b border-white/10 flex-shrink-0">
        <p className="font-serif text-lg text-white/90 leading-none">CowControl</p>
        <p className="font-mono text-xs tracking-widest text-white/40 uppercase mt-1">Campo "La Mascota"</p>
      </div>
      {renderNavigation(() => setMenuOpen(false))}
    </>
  );

  return (
    <div className="h-screen bg-background font-sans flex flex-col">
      <div className="flex shrink-0 items-center bg-[#1A3010] xl:contents">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            aria-label={`Abrir menú de ${menuLabel}`}
            className="flex size-11 shrink-0 items-center justify-center text-white xl:hidden"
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
        <div className="min-w-0 flex-1 xl:contents max-sm:[&_span]:hidden max-sm:[&_button]:px-1 max-[380px]:[&_button]:text-[11px] max-sm:[&>nav>div]:px-0">
          <RoleSwitcher active={role} onChange={onSwitchRole} />
        </div>
      </div>
      <div className="flex-1 min-h-0 flex">
        <aside className="hidden xl:flex w-56 shrink-0 bg-[#1A3010] h-full sticky top-0 self-start flex-col min-h-0">
          {navigation}
        </aside>
        {children}
      </div>
    </div>
  );
}
