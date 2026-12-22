import { CheckCircle, FileText, ShieldCheck, Calculator, BarChart2 } from "lucide-react";

import type { Usuario, View } from "../../../types";
import DashboardLayout from "../../../app/components/DashboardLayout";
import AdminHealthPanel from "../components/AdminHealthPanel";
import AdminCostsSection from "./AdminCostsSection";
import type { AdminArea } from "../../../hooks/useNavigation";

interface AdminDashboardProps {
  currentUser: Pick<Usuario, "email" | "nombre" | "rol"> | null;
  onSwitchUser: (email: string) => void;
  setView: (v: View) => void;

  // Navigation
  adminArea: AdminArea;
  setAdminArea: (v: AdminArea) => void;
  adminChartPeriod: "mensual" | "6-meses" | "anual";
  setAdminChartPeriod: (v: "mensual" | "6-meses" | "anual") => void;

  // Occupancy for the capacity alerts. The Pre-parto section left the admin
  // navigation (M-04); the Guachera one left with the costs reorganisation.
  jaulasOcupadas: number;
  jaulasCapacidad: number;
  corralesOcupados: number;
  corralesCapacidad: number;
}

export default function AdminDashboard({
  currentUser,
  onSwitchUser,
  setView,
  adminArea,
  setAdminArea,
  adminChartPeriod,
  setAdminChartPeriod,
  jaulasOcupadas,
  jaulasCapacidad,
  corralesOcupados,
  corralesCapacidad,
}: AdminDashboardProps) {
  // Costs live in their own section: they will grow (spec 026) and would weigh down the general dashboard.
  const areas: { id: AdminArea; label: string; icon: typeof BarChart2 }[] = [
    { id: "dashboard", label: "Dashboard General", icon: BarChart2 },
    { id: "costos", label: "Costos", icon: Calculator },
  ];

  const renderNavigation = (closeMenu: () => void) => (
    <>
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {areas.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-current={adminArea === id ? "page" : undefined}
            onClick={() => {
              closeMenu();
              setAdminArea(id);
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm font-medium transition-all ${
              adminArea === id
                ? "bg-accent/20 text-accent-foreground shadow-sm"
                : "text-white/60 hover:text-white/90 hover:bg-white/5"
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
      <div className="px-4 py-3.5 border-t border-white/10 space-y-1">
        <button
          onClick={() => {
            closeMenu();
            setView("admin-report");
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/50 hover:text-white/80 hover:bg-white/5 transition-all"
        >
          <FileText size={14} /> Reporte de Traspaso
        </button>
      </div>
    </>
  );

  return (
    <DashboardLayout
      menuLabel="administración"
      onSwitchUser={onSwitchUser}
      renderNavigation={renderNavigation}
    >
      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-4 md:px-6 py-3 hidden md:flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{adminArea === "dashboard" ? "Panel de control" : areas.find(a => a.id === adminArea)?.label}</p>
            <h1 className="font-serif text-xl text-foreground leading-tight">
              {adminArea === "dashboard" && "Resumen del Campo"}
              {adminArea === "costos" && "Costos y precios"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
              <ShieldCheck size={13} />
              {currentUser?.nombre}
              <span className="ml-1 px-1.5 py-0.5 bg-accent/10 text-accent border border-accent/20 rounded text-[11px] font-bold uppercase tracking-widest">Admin</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 md:px-6 py-6">

          {adminArea === "costos" && currentUser && (
            <AdminCostsSection currentUser={currentUser} periodo={adminChartPeriod} setPeriodo={setAdminChartPeriod} />
          )}

          {/* ═══ DASHBOARD GENERAL ═══ */}
          {adminArea === "dashboard" && (
            <div className="max-w-5xl mx-auto space-y-6">
              <AdminHealthPanel
                periodo={adminChartPeriod}
                setPeriodo={setAdminChartPeriod}
              />

              {/* Alertas de Capacidad */}
              {(() => {
                const jaulaPct = jaulasCapacidad > 0 ? jaulasOcupadas / jaulasCapacidad : 0;
                const corralPct = corralesCapacidad > 0 ? corralesOcupados / corralesCapacidad : 0;
                const jaulaLibres = jaulasCapacidad - jaulasOcupadas;
                const corralLibres = corralesCapacidad - corralesOcupados;
                const alerts: { type: string; msg: string }[] = [];
                if (jaulaPct >= 1) alerts.push({ type: "red", msg: "Sin jaulas disponibles. No se pueden ingresar más hembras." });
                else if (jaulaPct >= 0.8) alerts.push({ type: "amber", msg: `Jaulas casi llenas. Quedan ${jaulaLibres} disponible${jaulaLibres !== 1 ? "s" : ""}.` });
                if (corralPct >= 1) alerts.push({ type: "red", msg: "Sin corrales disponibles." });
                else if (corralPct >= 0.8) alerts.push({ type: "amber", msg: `Corrales casi llenos. Quedan ${corralLibres} disponible${corralLibres !== 1 ? "s" : ""}.` });
                return (
                  <div className="space-y-2">
                    {alerts.length === 0 ? (
                      <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
                        <CheckCircle size={16} className="text-emerald-500" />
                        <p className="text-sm text-muted-foreground">Ninguna alerta de capacidad activa</p>
                      </div>
                    ) : alerts.map((a, i) => (
                      <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border ${a.type === "red" ? "bg-red-50 border-red-200 text-red-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
                        <span className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${a.type === "red" ? "bg-red-500" : "bg-amber-500"}`} />
                        <p className="text-sm font-medium">{a.msg}</p>
                      </div>
                    ))}
                  </div>
                );
              })()}

            </div>
          )}

        </main>
      </div>
    </DashboardLayout>
  );
}
