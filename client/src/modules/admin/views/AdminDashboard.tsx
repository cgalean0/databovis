import { animalNumber, formatAnimalId } from "../../../utils/ids";
import { CheckCircle, AlertTriangle, Heart, FileText, ShieldCheck, Calculator, BarChart2 } from "lucide-react";

import type { Ternero, Usuario, View } from "../../../types";
import DashboardLayout from "../../../app/components/DashboardLayout";
import { fmtShort } from "../../../utils/dates";
import { StatusPill, EstadoText } from "../../../components/ui/display";
import AdminHealthPanel from "../components/AdminHealthPanel";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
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

  // Data: calves for Pre-parto and occupancy for the capacity alerts. The
  // Guachera admin section (export/import of weaned calves) left with the
  // costs reorganisation; that flow lives in the Guachera module.
  serverTerneros: Ternero[];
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
  serverTerneros,
  jaulasOcupadas,
  jaulasCapacidad,
  corralesOcupados,
  corralesCapacidad,
}: AdminDashboardProps) {
  // Animal tables show one page at a time (spec 023 S6); counts keep using the full lists.
  const prepartoRows = serverTerneros.filter((t) => t.estadoPreparto !== "INGRESADO");
  const prepartoPage = usePagination(prepartoRows);
  // Costs live in their own section: they will grow (spec 026) and would weigh down the general dashboard.
  const areas: { id: AdminArea; label: string; icon: typeof BarChart2 }[] = [
    { id: "dashboard", label: "Dashboard General", icon: BarChart2 },
    { id: "preparto", label: "Pre-Parto", icon: Heart },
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
              {adminArea === "preparto" && "Módulo Pre-Parto"}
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

          {/* ═══ PRE-PARTO ═══ */}
          {adminArea === "preparto" && (
            <div className="max-w-5xl mx-auto space-y-6">
              {(() => {
                const total = serverTerneros.length;
                const ingresadosCalc = serverTerneros.filter(t => t.estadoPreparto === "INGRESADO" && t.fechaIngresoGuachera);
                const con24h = ingresadosCalc.filter(t => {
                  if (!t.fechaIngresoGuachera) return false;
                  const diffH = (Date.now() - new Date(t.fechaIngresoGuachera).getTime()) / 36e5;
                  return diffH >= 24;
                });
                const exitoPct = total > 0 ? Math.round((con24h.length / total) * 100) : 0;

                // Mortandad estimada: NO_LISTO con indicadores críticos al nacer
                const mortandad = serverTerneros.filter(t =>
                  t.estadoPreparto === "NO_LISTO"
                  && (t.estadoGeneral === "Crítico" || (t.malformaciones && t.dificultadRespiratoria))
                );
                const mortPct = total > 0 ? Math.round((mortandad.length / total) * 100) : 0;

                return (
                  <div className="grid grid-cols-3 gap-5">
                    {/* Exito */}
                    <div className="bg-card border-2 border-emerald-300 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-medium text-muted-foreground leading-snug">Partos Exitosos</p>
                        <CheckCircle size={18} className="text-emerald-600" />
                      </div>
                      <p className="font-serif text-5xl text-foreground leading-none">{exitoPct}%</p>
                      <p className="text-xs font-medium text-muted-foreground mt-3">
                        {con24h.length} de {total} pasaron a guachera (+24h)
                      </p>
                    </div>

                    {/* Mortandad */}
                    <div className="bg-card border-2 border-red-300 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-medium text-muted-foreground leading-snug">Mortandad al Nacimiento</p>
                        <AlertTriangle size={18} className="text-red-600" />
                      </div>
                      <p className="font-serif text-5xl text-foreground leading-none">{mortPct}%</p>
                      <p className="text-xs font-medium text-muted-foreground mt-3">
                        {mortandad.length} {mortandad.length === 1 ? "ternero con condiciones críticas" : "terneros con condiciones críticas"}
                      </p>
                    </div>

                    {/* Natalidad */}
                    <div className="bg-card border-2 border-sky-300 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-medium text-muted-foreground leading-snug">Nacidos Vivos</p>
                        <Heart size={18} className="text-sky-600" />
                      </div>
                      <p className="font-serif text-5xl text-foreground leading-none">{total}</p>
                      <p className="text-xs font-medium text-muted-foreground mt-3">
                        {serverTerneros.filter(t => {
                          const m = new Date(t.fechaNacimiento).getMonth();
                          const y = new Date(t.fechaNacimiento).getFullYear();
                          const now = new Date();
                          return m === now.getMonth() && y === now.getFullYear();
                        }).length} registrados este mes
                      </p>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <p className="font-serif text-base text-foreground">Terneros en Pre-Parto</p>
                  <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                    {prepartoRows.length} terneros sin ingresar a guachera
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted border-b border-border">
                        {["Identificación", "Nacimiento", "Vaca Madre", "Sexo", "Peso", "Est. General", "Estado"].map(h => (
                          <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {prepartoPage.items.map(t => (
                        <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(t)}</p>
                            {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">Btn {formatAnimalId(t.botonIdentificatorio)}</p>}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">{fmtShort(t.fechaNacimiento)}</td>
                          <td className="px-4 py-3 font-mono text-xs">{formatAnimalId(t.vacaMadre)}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                          <td className="px-4 py-3 font-mono text-xs">{t.peso} kg</td>
                          <td className="px-4 py-3"><EstadoText estado={t.estadoGeneral} /></td>
                          <td className="px-4 py-3"><StatusPill estado={t.estadoPreparto} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-5 pb-4">
                  <Pagination page={prepartoPage} onPageChange={prepartoPage.setPage} />
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <p className="font-serif text-base text-foreground">Reglas del Módulo</p>
                </div>
                <div className="p-5 space-y-3">
                  {["El ternero debe registrarse dentro de las 2 horas posteriores al nacimiento",
                    "Debe pasar a Guachera en menos de 48 horas desde el nacimiento",
                    "Si supera las 48 horas, se genera alerta CRITICAL al veterinario",
                    "El partero puede editar solo dentro de las 24 horas de creada la ficha"
                  ].map((rule, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/30 mt-1.5 flex-shrink-0" />
                      <span>{rule}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}




        </main>
      </div>
    </DashboardLayout>
  );
}
