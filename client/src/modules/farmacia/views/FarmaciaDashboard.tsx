import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  ClipboardList,
  FileWarning,
  LayoutDashboard,
  PackagePlus,
  Pill,
  Scale,
  ShieldCheck,
  Warehouse,
} from "lucide-react";
import DashboardLayout from "../../../app/components/DashboardLayout";
import type { Rol, Usuario } from "../../../types/ternero";
import { computeShortages } from "../domain/shortages";
import { PharmacyProvider, usePharmacy } from "../hooks/PharmacyProvider";
import { pharmacyRepository } from "../repository";
import PharmacySummary from "../components/PharmacySummary";
import ProductsSection from "../components/ProductsSection";
import IntakesSection from "../components/IntakesSection";
import MovementsSection from "../components/MovementsSection";
import ShortagesSection from "../components/ShortagesSection";
import OrdersSection from "../components/OrdersSection";
import AreaStocksSection from "../components/AreaStocksSection";
import BalancesSection from "../components/BalancesSection";
import BalanceReportView from "./BalanceReportView";
import { ConfirmDialog } from "../components/common";
import ShortageDocView from "./ShortageDocView";
import type { Balance, ShortageDoc } from "../domain/types";

export type FarmaciaSection = "resumen" | "productos" | "ingresos" | "pedidos" | "faltantes" | "movimientos" | "areas" | "balance";

const SECTIONS: { id: FarmaciaSection; label: string; icon: typeof Pill }[] = [
  { id: "resumen", label: "Resumen", icon: LayoutDashboard },
  { id: "pedidos", label: "Pedidos", icon: ClipboardList },
  { id: "productos", label: "Productos", icon: Pill },
  { id: "ingresos", label: "Ingresos de compra", icon: PackagePlus },
  { id: "faltantes", label: "Faltantes", icon: FileWarning },
  { id: "movimientos", label: "Movimientos", icon: ArrowLeftRight },
  { id: "areas", label: "Stock por área", icon: Warehouse },
  { id: "balance", label: "Balance", icon: Scale },
];

interface FarmaciaDashboardProps {
  currentUser: Usuario;
  onSwitchRole: (rol: Rol) => void;
}

export default function FarmaciaDashboard({ currentUser, onSwitchRole }: FarmaciaDashboardProps) {
  return (
    <PharmacyProvider repository={pharmacyRepository} user={currentUser}>
      <FarmaciaDashboardContent currentUser={currentUser} onSwitchRole={onSwitchRole} />
    </PharmacyProvider>
  );
}

function FarmaciaDashboardContent({ currentUser, onSwitchRole }: FarmaciaDashboardProps) {
  const [section, setSection] = useState<FarmaciaSection>("resumen");
  const [openDoc, setOpenDoc] = useState<ShortageDoc | null>(null);
  const [openReport, setOpenReport] = useState<Balance | null>(null);
  const { state, loadError, hasUnsavedChanges } = usePharmacy();
  // Navigation that would drop unsaved edits waits here until the user confirms.
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const guarded = (action: () => void) => (hasUnsavedChanges ? setPendingLeave(() => action) : action());
  const goTo = (id: FarmaciaSection) => guarded(() => setSection(id));

  const counts: Partial<Record<FarmaciaSection, number>> = state
    ? {
        pedidos: state.orders.filter((o) => o.status === "PENDIENTE" || o.status === "EN_PREPARACION").length,
        faltantes: computeShortages(state.products).length,
      }
    : {};
  const current = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  const renderNavigation = (closeMenu: () => void) => (
    <>
      <nav className="flex-1 overflow-y-auto min-h-0 p-3 space-y-0.5" aria-label="Secciones de farmacia">
        <p className="font-mono text-[11px] tracking-widest text-white/30 uppercase mb-1.5 px-3">Farmacia central</p>
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={section === id ? "page" : undefined}
            onClick={() => {
              closeMenu();
              goTo(id);
            }}
            className={`tap-target w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              section === id
                ? "bg-accent/20 text-accent-foreground shadow-sm"
                : "text-white/60 hover:text-white/90 hover:bg-white/5"
            }`}
          >
            <Icon size={16} aria-hidden="true" />
            <span className="flex-1 text-left">{label}</span>
            {counts[id] ? <span className="text-xs font-mono font-bold text-white/50">{counts[id]}</span> : null}
          </button>
        ))}
      </nav>
      <div className="px-4 py-3.5 border-t border-white/10 flex-shrink-0">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5">
          <ShieldCheck size={13} aria-hidden="true" className="text-white/50" />
          <span className="text-xs text-white/70">{currentUser.nombre}</span>
        </div>
      </div>
    </>
  );

  let content: ReactNode;
  if (loadError) {
    content = <p className="text-sm text-destructive">No se pudieron cargar los datos de farmacia: {loadError}</p>;
  } else if (!state) {
    content = <p className="text-sm text-muted-foreground">Cargando…</p>;
  } else if (section === "resumen") {
    content = <PharmacySummary state={state} onNavigate={goTo} />;
  } else if (section === "pedidos") {
    content = <OrdersSection />;
  } else if (section === "productos") {
    content = <ProductsSection />;
  } else if (section === "ingresos") {
    content = <IntakesSection />;
  } else if (section === "faltantes") {
    content = <ShortagesSection onOpenDoc={setOpenDoc} />;
  } else if (section === "movimientos") {
    content = <MovementsSection />;
  } else if (section === "areas") {
    content = <AreaStocksSection />;
  } else if (section === "balance") {
    content = <BalancesSection onOpenReport={setOpenReport} />;
  }

  if (openReport) return <BalanceReportView balance={openReport} onBack={() => setOpenReport(null)} />;
  if (openDoc) return <ShortageDocView doc={openDoc} onBack={() => setOpenDoc(null)} />;

  return (
    <DashboardLayout
      role="ENCARGADO_FARMACIA"
      menuLabel="farmacia"
      onSwitchRole={(rol) => guarded(() => onSwitchRole(rol))}
      renderNavigation={renderNavigation}
    >
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        <header className="bg-card border-b border-border px-4 md:px-6 py-3 sticky top-0 z-10">
          <p className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Farmacia central</p>
          <h1 className="font-serif text-xl text-foreground leading-tight text-balance">{current.label}</h1>
        </header>
        <main className="flex-1 overflow-y-auto px-4 md:px-6 py-5 md:py-6">{content}</main>
      </div>
      {pendingLeave && (
        <ConfirmDialog
          title="¿Salir sin guardar el conteo?"
          description="Hay cantidades del balance que no guardaste. Volvé y tocá “Guardar avance”, o salí y se pierden."
          confirmLabel="Salir sin guardar"
          tone="danger"
          onClose={() => setPendingLeave(null)}
          onConfirm={() => {
            const leave = pendingLeave;
            setPendingLeave(null);
            leave();
          }}
        />
      )}
    </DashboardLayout>
  );
}
