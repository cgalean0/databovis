import {
  CheckCircle, Clock, AlertTriangle, Home, Heart,
  FileText, Download, LogOut, ShieldCheck, Settings,
  TrendingUp, TrendingDown, Droplets, BarChart2, ArrowLeft,
  Calendar,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

import type { Ternero } from "../../../types";
import { fmtShort, diasEnGuachera } from "../../../utils/dates";
import { isDeslechado } from "../../../utils/stages";
import { StatusPill, EstadoText, StageBadge } from "../../../components/ui/display";
import { downloadImportTxt } from "../../../utils/export";

interface AdminDashboardProps {
  currentUser: { email: string; nombre: string } | null;
  logout: () => void;
  setView: (v: string) => void;

  // Navigation
  adminArea: "dashboard" | "preparto" | "guachera" | "feedlot" | "tambo";
  setAdminArea: (v: "dashboard" | "preparto" | "guachera" | "feedlot" | "tambo") => void;
  adminChartPeriod: "mensual" | "6-meses" | "anual";
  setAdminChartPeriod: (v: "mensual" | "6-meses" | "anual") => void;
  adminGuacheraExport: boolean;
  setAdminGuacheraExport: (v: boolean) => void;

  // Data
  serverTerneros: Ternero[];
  ingresados: Ternero[];
  jaulasOcupadas: number;
  jaulasCapacidad: number;
  setJaulasCapacidad: (v: number) => void;
  corralesOcupados: number;
  corralesCapacidad: number;
  setCorralesCapacidad: (v: number) => void;
  corralesTernerosPorGrupo: number;
  setCorralesTernerosPorGrupo: (v: number) => void;

  // Export/Import
  exportarDeslechado: (t: Ternero) => void;
  exportarTodosDeslechados: () => void;
  handleImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  importedData: any;
  setImportedData: (v: any) => void;
  importError: string | null;
  setImportError: (v: string | null) => void;
}

export default function AdminDashboard({
  currentUser,
  logout,
  setView,
  adminArea,
  setAdminArea,
  adminChartPeriod,
  setAdminChartPeriod,
  adminGuacheraExport,
  setAdminGuacheraExport,
  serverTerneros,
  ingresados,
  jaulasOcupadas,
  jaulasCapacidad,
  setJaulasCapacidad,
  corralesOcupados,
  corralesCapacidad,
  setCorralesCapacidad,
  corralesTernerosPorGrupo,
  setCorralesTernerosPorGrupo,
  exportarDeslechado,
  exportarTodosDeslechados,
  handleImport,
  importedData,
  setImportedData,
  importError,
  setImportError,
}: AdminDashboardProps) {
  const weekData = [
    { semana: "Sem 1", terneros: 8 },
    { semana: "Sem 2", terneros: 12 },
    { semana: "Sem 3", terneros: 15 },
    { semana: "Sem 4", terneros: 10 },
  ];

  const recentIngresados = serverTerneros
    .filter(t => t.estadoPreparto === "INGRESADO" && t.fechaIngresoGuachera)
    .sort((a, b) => new Date(b.fechaIngresoGuachera!).getTime() - new Date(a.fechaIngresoGuachera!).getTime())
    .slice(0, 4);

  const fallbackIngresos = [
    { id: "T-2026-045", vaca: "V-1234", fecha: "05/07/2026" },
    { id: "T-2026-044", vaca: "V-1198", fecha: "04/07/2026" },
    { id: "T-2026-043", vaca: "V-1087", fecha: "04/07/2026" },
    { id: "T-2026-041", vaca: "V-0994", fecha: "03/07/2026" },
  ];

  const alerts = [
    { level: "red" as const, text: "2 terneros en Pre-Parto >48h" },
    { level: "amber" as const, text: "5 terneros sin calostro registrado" },
    { level: "amber" as const, text: "3 tratamientos pendientes >48h" },
  ];


  const areas = [
    { id: "dashboard" as const, label: "Dashboard General", icon: BarChart2 },
    { id: "preparto" as const, label: "Pre-Parto", icon: Heart },
    { id: "guachera" as const, label: "Guachera", icon: Home },
    { id: "feedlot" as const, label: "Feedlot / Carne", icon: TrendingUp },
    { id: "tambo" as const, label: "Tambo / Leche", icon: Droplets },
  ];

  return (
    <div className="h-screen bg-background font-sans flex">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 bg-[#1A3010] h-screen sticky top-0 self-start flex flex-col">
        <div className="px-4 py-5 border-b border-white/10 flex-shrink-0">
          <p className="font-serif text-lg text-white/90 leading-none">CowControl</p>
          <p className="font-mono text-xs tracking-widest text-white/40 uppercase mt-1">Campo "La Mascota"</p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {areas.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setAdminArea(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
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
            onClick={() => setView("admin-report")}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/50 hover:text-white/80 hover:bg-white/5 transition-all"
          >
            <FileText size={14} /> Reporte de Traspaso
          </button>
          <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-white/40 hover:text-white/70 hover:bg-white/5 transition-all">
            <LogOut size={13} /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-6 py-3 flex items-center justify-between sticky top-0 z-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{adminArea === "dashboard" ? "Panel de control" : areas.find(a => a.id === adminArea)?.label}</p>
            <h1 className="font-serif text-xl text-foreground leading-tight">
              {adminArea === "dashboard" && "Resumen del Campo"}
              {adminArea === "preparto" && "Módulo Pre-Parto"}
              {adminArea === "guachera" && "Módulo Guachera"}
              {adminArea === "feedlot" && "Feedlot / Engorde"}
              {adminArea === "tambo" && "Tambo / Producción Lechera"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
              <ShieldCheck size={13} />
              {currentUser?.nombre}
              <span className="ml-1 px-1.5 py-0.5 bg-accent/10 text-accent border border-accent/20 rounded text-[11px] font-bold uppercase tracking-widest">Admin</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs text-emerald-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Conectado
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-6 py-6">

          {/* ═══ DASHBOARD GENERAL ═══ */}
          {adminArea === "dashboard" && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="grid grid-cols-3 gap-5">
                {[
                  { label: "Nacimientos del Mes", value: 45, sub: "↑ 12% vs mes anterior", Icon: TrendingUp, iconCls: "text-emerald-600", subCls: "text-emerald-700", border: "border-primary/25", accent: <Calendar size={18} className="text-primary" /> },
                  { label: "En Guachera Actuales", value: ingresados.length || 89, sub: "7 corrales activos", Icon: null, iconCls: "", subCls: "text-blue-700", border: "border-blue-200", accent: <Home size={18} className="text-blue-600" /> },
                  { label: "Egresados del Mes", value: 12, sub: "↓ 5% vs mes anterior", Icon: TrendingDown, iconCls: "text-red-500", subCls: "text-red-600", border: "border-border", accent: <CheckCircle size={18} className="text-muted-foreground" /> },
                ].map(({ label, value, sub, Icon, iconCls, subCls, border, accent }) => (
                  <div key={label} className={`bg-card border-2 ${border} rounded-xl p-5`}>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm font-medium text-muted-foreground leading-snug">{label}</p>
                      {accent}
                    </div>
                    <p className="font-serif text-5xl text-foreground leading-none">{value}</p>
                    <div className="flex items-center gap-1.5 mt-3">
                      {Icon && <Icon size={13} className={iconCls} />}
                      <p className={`text-xs font-medium ${subCls}`}>{sub}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Capacity cards */}
              <div className="grid grid-cols-2 gap-4">
                {([
                  { label: "Jaulas", ocupados: jaulasOcupadas, capacidad: jaulasCapacidad },
                  { label: "Corrales", ocupados: corralesOcupados, capacidad: corralesCapacidad },
                ] as const).map(({ label, ocupados, capacidad }) => {
                  const pct = capacidad > 0 ? ocupados / capacidad : 0;
                  const bg = pct >= 1 ? "bg-red-50 border-red-300" : pct >= 0.8 ? "bg-amber-50 border-amber-300" : "bg-emerald-50 border-emerald-300";
                  const txt = pct >= 1 ? "text-red-800" : pct >= 0.8 ? "text-amber-800" : "text-emerald-800";
                  const libres = capacidad - ocupados;
                  return (
                    <div key={label} className={`${bg} ${txt} border-2 rounded-xl p-5`}>
                      <p className="text-sm font-medium mb-3">{label}</p>
                      <p className="font-serif text-4xl font-bold">{ocupados} / {capacidad}</p>
                      <p className="font-mono text-xs mt-1 uppercase tracking-wider">
                        {libres > 0 ? `${libres} libre${libres !== 1 ? "s" : ""}` : "Sin espacios libres"}
                      </p>
                    </div>
                  );
                })}
              </div>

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

              {/* ═══ LINE CHART: Guachera — Ingresos vs Muertes ═══ */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                  <div>
                    <p className="font-serif text-base text-foreground">Guachera — Ingresos vs Mortandad</p>
                    <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                      {adminChartPeriod === "mensual" && "Últimos 12 meses"}
                      {adminChartPeriod === "6-meses" && "Últimos 6 meses"}
                      {adminChartPeriod === "anual" && "Últimos 5 años"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(["mensual", "6-meses", "anual"] as const).map(p => (
                      <button
                        key={p}
                        onClick={() => setAdminChartPeriod(p)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                          adminChartPeriod === p
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {p === "mensual" ? "Mensual" : p === "6-meses" ? "6 Meses" : "Anual"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-5" style={{ height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={(() => {
                      if (adminChartPeriod === "anual") {
                        return [
                          { label: "2022", ingresos: 380, muertes: 42 },
                          { label: "2023", ingresos: 410, muertes: 35 },
                          { label: "2024", ingresos: 445, muertes: 28 },
                          { label: "2025", ingresos: 470, muertes: 22 },
                          { label: "2026", ingresos: 245, muertes: 11 },
                        ];
                      }
                      const meses = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
                      const mesesData = [
                        { ingresos: 32, muertes: 5 },
                        { ingresos: 28, muertes: 4 },
                        { ingresos: 38, muertes: 3 },
                        { ingresos: 41, muertes: 4 },
                        { ingresos: 35, muertes: 2 },
                        { ingresos: 44, muertes: 3 },
                        { ingresos: 39, muertes: 2 },
                        { ingresos: 47, muertes: 3 },
                        { ingresos: 42, muertes: 1 },
                        { ingresos: 45, muertes: 2 },
                        { ingresos: 38, muertes: 1 },
                        { ingresos: 40, muertes: 1 },
                      ];
                      const now = new Date();
                      const currentMonth = now.getMonth();
                      if (adminChartPeriod === "6-meses") {
                        return Array.from({ length: 6 }, (_, i) => {
                          const idx = (currentMonth - 5 + i + 12) % 12;
                          return { label: meses[idx], ingresos: mesesData[idx].ingresos, muertes: mesesData[idx].muertes };
                        });
                      }
                      return Array.from({ length: 12 }, (_, i) => {
                        const idx = (currentMonth - 11 + i + 12) % 12;
                        return { label: meses[idx], ingresos: mesesData[idx].ingresos, muertes: mesesData[idx].muertes };
                      });
                    })()}
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(44,30,9,0.07)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fontFamily: "DM Mono", fill: "#6B5F4A" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fontFamily: "DM Mono", fill: "#6B5F4A" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: "#FAF7F0", border: "1px solid rgba(44,30,9,0.12)", borderRadius: 8, fontFamily: "DM Mono", fontSize: 14 }} />
                      <Legend wrapperStyle={{ fontSize: 12, fontFamily: "DM Mono" }} />
                      <Line type="monotone" dataKey="ingresos" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 3, fill: "#16a34a" }} activeDot={{ r: 5, fill: "#16a34a" }} name="Ingresos a Guachera" />
                      <Line type="monotone" dataKey="muertes" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 3, fill: "#dc2626" }} activeDot={{ r: 5, fill: "#dc2626" }} name="Mortandad" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* ═══ LINE CHART: Pre-Parto — Nacimientos vs Muertes Neonatales ═══ */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                  <div>
                    <p className="font-serif text-base text-foreground">Pre-Parto — Nacimientos vs Muertes Neonatales</p>
                    <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                      {adminChartPeriod === "mensual" && "Últimos 12 meses"}
                      {adminChartPeriod === "6-meses" && "Últimos 6 meses"}
                      {adminChartPeriod === "anual" && "Últimos 5 años"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(["mensual", "6-meses", "anual"] as const).map(p => (
                      <button
                        key={p}
                        onClick={() => setAdminChartPeriod(p)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                          adminChartPeriod === p
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {p === "mensual" ? "Mensual" : p === "6-meses" ? "6 Meses" : "Anual"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-5" style={{ height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={(() => {
                      if (adminChartPeriod === "anual") {
                        return [
                          { label: "2022", exitosos: 395, neonatales: 18 },
                          { label: "2023", exitosos: 422, neonatales: 14 },
                          { label: "2024", exitosos: 458, neonatales: 11 },
                          { label: "2025", exitosos: 480, neonatales: 9 },
                          { label: "2026", exitosos: 250, neonatales: 4 },
                        ];
                      }
                      const meses = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
                      const mesesData = [
                        { exitosos: 34, neonatales: 3 },
                        { exitosos: 30, neonatales: 2 },
                        { exitosos: 40, neonatales: 2 },
                        { exitosos: 43, neonatales: 3 },
                        { exitosos: 37, neonatales: 1 },
                        { exitosos: 46, neonatales: 2 },
                        { exitosos: 41, neonatales: 1 },
                        { exitosos: 49, neonatales: 2 },
                        { exitosos: 44, neonatales: 1 },
                        { exitosos: 47, neonatales: 1 },
                        { exitosos: 40, neonatales: 1 },
                        { exitosos: 42, neonatales: 0 },
                      ];
                      const now = new Date();
                      const currentMonth = now.getMonth();
                      if (adminChartPeriod === "6-meses") {
                        return Array.from({ length: 6 }, (_, i) => {
                          const idx = (currentMonth - 5 + i + 12) % 12;
                          return { label: meses[idx], exitosos: mesesData[idx].exitosos, neonatales: mesesData[idx].neonatales };
                        });
                      }
                      return Array.from({ length: 12 }, (_, i) => {
                        const idx = (currentMonth - 11 + i + 12) % 12;
                        return { label: meses[idx], exitosos: mesesData[idx].exitosos, neonatales: mesesData[idx].neonatales };
                      });
                    })()}
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(44,30,9,0.07)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fontFamily: "DM Mono", fill: "#6B5F4A" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fontFamily: "DM Mono", fill: "#6B5F4A" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: "#FAF7F0", border: "1px solid rgba(44,30,9,0.12)", borderRadius: 8, fontFamily: "DM Mono", fontSize: 14 }} />
                      <Legend wrapperStyle={{ fontSize: 12, fontFamily: "DM Mono" }} />
                      <Line type="monotone" dataKey="exitosos" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 3, fill: "#16a34a" }} activeDot={{ r: 5, fill: "#16a34a" }} name="Nacimientos Exitosos" />
                      <Line type="monotone" dataKey="neonatales" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 3, fill: "#dc2626" }} activeDot={{ r: 5, fill: "#dc2626" }} name="Muertes Neonatales" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border flex items-center gap-2">
                  <Home size={15} className="text-blue-600" />
                  <p className="font-serif text-base text-foreground">Últimos Ingresos a Guachera</p>
                </div>
                <div className="divide-y divide-border">
                  {(recentIngresados.length > 0 ? recentIngresados.map(t => ({ id: t.id, vaca: t.vacaMadre, fecha: fmtShort(t.fechaIngresoGuachera!) })) : fallbackIngresos).map(row => (
                    <div key={row.id} className="px-5 py-3.5 flex items-center justify-between">
                      <div>
                        <p className="font-mono text-xs font-semibold text-foreground">{row.id}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Vaca: {row.vaca}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Ingresó</p>
                        <p className="text-xs font-medium text-foreground">{row.fecha}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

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
                    {serverTerneros.filter(t => t.estadoPreparto !== "INGRESADO").length} terneros sin ingresar a guachera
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
                      {serverTerneros.filter(t => t.estadoPreparto !== "INGRESADO").map(t => (
                        <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-foreground text-sm">{t.caravana || "—"}</p>
                            {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">{t.botonIdentificatorio}</p>}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">{fmtShort(t.fechaNacimiento)}</td>
                          <td className="px-4 py-3 font-mono text-xs">{t.vacaMadre}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                          <td className="px-4 py-3 font-mono text-xs">{t.peso} kg</td>
                          <td className="px-4 py-3"><EstadoText estado={t.estadoGeneral} /></td>
                          <td className="px-4 py-3"><StatusPill estado={t.estadoPreparto} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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

          {/* ═══ GUACHERA ═══ */}
          {adminArea === "guachera" && (
            <>
              {/* Admin export/import toggle button */}
              {!adminGuacheraExport && (
                <div className="flex items-center justify-end mb-4">
                  <button
                    onClick={() => setAdminGuacheraExport(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
                  >
                    <Download size={14} /> Exportar / Importar
                  </button>
                </div>
              )}

              {adminGuacheraExport ? (
                /* ── Admin Export / Import View ── */
                <div className="max-w-5xl mx-auto">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="font-serif text-xl text-foreground">Exportar / Importar — Guachera</h2>
                      <p className="text-sm text-muted-foreground mt-0.5">Exportar deslechados como JSON o importar historiales</p>
                    </div>
                    <button
                      onClick={() => setAdminGuacheraExport(false)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-semibold hover:bg-muted transition-all"
                    >
                      <ArrowLeft size={14} /> Volver a Guachera
                    </button>
                  </div>

                  {/* Export Section */}
                  {(() => {
                    const deslechados = serverTerneros.filter(t => t.estadoPreparto === "INGRESADO" && t.etapaActual && isDeslechado(t.etapaActual));
                    return (
                      <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
                        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                          <div>
                            <h3 className="font-serif text-base text-foreground">Exportar Deslechados</h3>
                            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                              Los animales en etapa DESLECHADA / DESLECHADO pueden exportarse como JSON
                            </p>
                          </div>
                          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                            {deslechados.length} deslechado{deslechados.length !== 1 ? "s" : ""}
                          </span>
                        </div>
                        {deslechados.length === 0 ? (
                          <div className="px-5 py-12 text-center text-muted-foreground text-sm">
                            <Download size={28} className="mx-auto text-muted-foreground/50 mb-3" />
                            <p>No hay animales en etapa DESLECHADA o DESLECHADO.</p>
                          </div>
                        ) : (
                          <>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-muted border-b border-border">
                                    {["Identificación", "Sexo", "Ingreso", "Días", "Etapa", "Exportar"].map(h => (
                                      <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {deslechados.map(t => (
                                    <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                                      <td className="px-4 py-3">
                                        <p className="font-semibold text-foreground text-sm">{t.caravana || t.id}</p>
                                        {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">{t.botonIdentificatorio}</p>}
                                      </td>
                                      <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? fmtShort(t.fechaIngresoGuachera) : "—"}</td>
                                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.fechaIngresoGuachera ? `${diasEnGuachera(t.fechaIngresoGuachera)}d` : "—"}</td>
                                      <td className="px-4 py-3"><StageBadge etapa={t.etapaActual!} /></td>
                                      <td className="px-4 py-3">
                                        <button
                                          onClick={() => exportarDeslechado(t)}
                                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200 transition-all whitespace-nowrap"
                                        >
                                          <Download size={11} /> Exportar
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div className="px-5 py-4 border-t border-border flex items-center justify-between">
                              <p className="font-mono text-xs text-muted-foreground">
                                Exportación incluye datos del animal, etapas y pesos
                              </p>
                              <button
                                onClick={exportarTodosDeslechados}
                                className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all"
                              >
                                <Download size={14} /> Exportar Todos ({deslechados.length})
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {/* Import Section */}
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-border">
                      <h3 className="font-serif text-base text-foreground">Importar Historial</h3>
                      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                        Seleccione un archivo JSON exportado previamente
                      </p>
                    </div>
                    <div className="p-5">
                      <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
                        <input
                          type="file"
                          accept=".json"
                          onChange={handleImport}
                          className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer file:cursor-pointer"
                        />
                        <p className="font-mono text-xs text-muted-foreground mt-3">Solo archivos .json con formato de exportación de CowControl</p>
                      </div>

                      {importError && (
                        <div className="mt-4 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                          <AlertTriangle size={16} className="text-red-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-semibold text-red-800">Error de importación</p>
                            <p className="text-sm text-red-700 mt-0.5">{importError}</p>
                          </div>
                        </div>
                      )}

                      {importedData && (
                        <>
                          <div className="mt-5">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <h4 className="font-serif text-base text-foreground">Datos Importados</h4>
                                <span className="font-mono text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">
                                  {importedData.animales.length} animal{importedData.animales.length !== 1 ? "es" : ""}
                                </span>
                              </div>
                              <button
                                onClick={() => downloadImportTxt(importedData)}
                                className="flex items-center gap-2 px-4 py-2 bg-card border border-border text-foreground rounded-xl text-sm font-medium hover:bg-muted transition-all"
                              >
                                <FileText size={14} /> Descargar como TXT
                              </button>
                            </div>
                            <div className="overflow-x-auto border border-border rounded-xl">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-muted border-b border-border">
                                    {["ID Interno", "Caravana", "Sexo", "Nacimiento", "Ingreso", "Etapa Egreso", "Fecha Egreso"].map(h => (
                                      <th key={h} className="text-left px-3 py-2.5 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {importedData.animales.map((a: any, i: number) => (
                                    <tr key={i} className="hover:bg-muted/50 transition-colors">
                                      <td className="px-3 py-2.5 font-semibold text-foreground text-xs">{a.id_interno}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.senasa_caravana || "—"}</td>
                                      <td className="px-3 py-2.5 text-xs text-muted-foreground">{a.sexo}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_nacimiento}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_ingreso_guachera || "—"}</td>
                                      <td className="px-3 py-2.5 text-xs">{a.etapa_egreso}</td>
                                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{a.fecha_egreso}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                          <div className="mt-4 pt-4 border-t border-border flex items-center gap-3">
                            <button
                              onClick={() => { setImportedData(null); setImportError(null); }}
                              className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border text-foreground rounded-xl text-sm font-medium hover:bg-muted transition-all"
                            >
                              Limpiar
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="grid grid-cols-3 gap-5">
                {[
                  { label: "Ingresados", value: ingresados.length, sub: "terneros en guachera", border: "border-blue-300", accent: <Home size={18} className="text-blue-600" /> },
                  { label: "Tiempo Promedio", value: "45", sub: "días de permanencia", suffix: "días", border: "border-primary/25", accent: <Calendar size={18} className="text-primary" /> },
                  { label: "Tasa de Mortalidad", value: "2.2", sub: "% del período", suffix: "%", border: "border-border", accent: <TrendingDown size={18} className="text-muted-foreground" /> },
                ].map(({ label, value, sub, border, accent, suffix }) => (
                  <div key={label} className={`bg-card border-2 ${border} rounded-xl p-5`}>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm font-medium text-muted-foreground leading-snug">{label}</p>
                      {accent}
                    </div>
                    <p className="font-serif text-5xl text-foreground leading-none">{value}{suffix ? <span className="text-2xl text-muted-foreground ml-1">{suffix}</span> : ""}</p>
                    <p className="text-xs font-medium text-muted-foreground mt-3">{sub}</p>
                  </div>
                ))}
              </div>

              {/* Admin Capacity Config */}
              <details className="bg-card border border-border rounded-xl overflow-hidden">
                <summary className="px-5 py-3 border-b border-border cursor-pointer hover:bg-muted transition-colors flex items-center gap-2 text-sm font-medium text-foreground">
                  <Settings size={14} /> Configurar Capacidad
                </summary>
                <div className="p-5 space-y-4">
                  <div className="flex items-end gap-4">
                    <div className="flex-1">
                      <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Jaulas (máx)</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={jaulasCapacidad}
                        onChange={e => setJaulasCapacidad(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Corrales (máx)</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={corralesCapacidad}
                        onChange={e => setCorralesCapacidad(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5">Terneros x Corral</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={corralesTernerosPorGrupo}
                        onChange={e => setCorralesTernerosPorGrupo(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">Los cambios se aplican inmediatamente. La capacidad configurada se usa para calcular ocupación y alertas.</p>
                </div>
              </details>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <p className="font-serif text-base text-foreground">Estado de Calostro</p>
                  <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-0.5">45 terneros evaluados</p>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex items-center gap-6 text-sm flex-wrap">
                    <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-emerald-500 flex-shrink-0" /><span className="font-medium text-emerald-800">Positivo: 32 (71%)</span></span>
                    <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-red-400 flex-shrink-0" /><span className="font-medium text-red-800">Negativo: 5 (11%)</span></span>
                    <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-amber-400 flex-shrink-0" /><span className="font-medium text-amber-800">En espera: 8 (18%)</span></span>
                  </div>
                  <div className="h-4 bg-muted rounded-full overflow-hidden flex">
                    <div className="bg-emerald-500 h-full" style={{ width: "71%" }} />
                    <div className="bg-red-400 h-full" style={{ width: "11%" }} />
                    <div className="bg-amber-400 h-full" style={{ width: "18%" }} />
                  </div>
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border">
                  <p className="font-serif text-base text-foreground">Últimos Ingresos a Guachera</p>
                </div>
                <div className="divide-y divide-border">
                  {(recentIngresados.length > 0 ? recentIngresados.map(t => ({ id: t.id, vaca: t.vacaMadre, fecha: fmtShort(t.fechaIngresoGuachera!) })) : fallbackIngresos).map(row => (
                    <div key={row.id} className="px-5 py-3.5 flex items-center justify-between">
                      <div>
                        <p className="font-mono text-xs font-semibold text-foreground">{row.id}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Vaca: {row.vaca}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Ingresó</p>
                        <p className="text-xs font-medium text-foreground">{row.fecha}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
          )}

          {/* ═══ FEEDLOT / TAMBO ═══ */}
          {(adminArea === "feedlot" || adminArea === "tambo") && (
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-5">
                {adminArea === "feedlot" ? <TrendingUp size={28} className="text-muted-foreground" /> : <Droplets size={28} className="text-muted-foreground" />}
              </div>
              <h2 className="font-serif text-2xl text-foreground mb-2">
                {adminArea === "feedlot" ? "Feedlot / Engorde" : "Tambo / Producción Lechera"}
              </h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
                Este módulo estará disponible en la próxima fase del desarrollo.
                {adminArea === "feedlot"
                  ? " Incluirá seguimiento de engorde, gestión de lotes y exportación a SENASA."
                  : " Incluirá control de producción lechera, servicios, preñez y lactancia."}
              </p>
              <div className="mt-6 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-700">
                <Clock size={12} /> Próximamente
              </div>
            </div>
          )}



        </main>
      </div>
    </div>
  );
}
