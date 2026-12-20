import {
  AlertTriangle, ArrowLeft, Download, RefreshCw,
} from "lucide-react";

import type { Ternero, View } from "../../../types";

interface AdminReportProps {
  currentUser: { email: string; nombre: string } | null;
  setView: (v: View) => void;
  ingresados: Ternero[];
}

export default function AdminReport({
  currentUser,
  setView,
  ingresados,
}: AdminReportProps) {
  const sections: { title: string; rows: [string, string][] }[] = [
    {
      title: "1. RESUMEN GENERAL",
      rows: [
        ["Terneros ingresados en el mes", "45"],
        ["Terneros en guachera actuales", String(ingresados.length || 89)],
        ["Terneros egresados del mes", "12"],
        ["Tasa de mortalidad", "2.2%"],
        ["Promedio de permanencia", "45 días"],
      ],
    },
    {
      title: "2. INGRESOS POR SEMANA",
      rows: [
        ["Semana 1", "8 terneros"],
        ["Semana 2", "12 terneros"],
        ["Semana 3", "15 terneros"],
        ["Semana 4", "10 terneros"],
      ],
    },
    {
      title: "3. ESTADO DE CALOSTRO",
      rows: [
        ["Positivo", "32 (71%)"],
        ["Negativo", "5 (11%)"],
        ["En espera", "8 (18%)"],
      ],
    },
    {
      title: "4. TRATAMIENTOS",
      rows: [
        ["Tratamientos totales", "78"],
        ["Completados", "65 (83%)"],
        ["Pendientes", "13 (17%)"],
      ],
    },
  ];

  const alertRows = [
    "2 terneros en Pre-Parto >48h",
    "5 terneros sin calostro registrado",
    "3 tratamientos pendientes por más de 48h",
  ];

  return (
    <div className="min-h-screen bg-muted font-sans">
      <header className="bg-primary sticky top-0 z-10 shadow-sm print:hidden">
        <div className="max-w-4xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setView("admin-dashboard")} aria-label="Volver" className="p-1.5 rounded-full hover:bg-primary-foreground/10 text-primary-foreground/70 hover:text-primary-foreground transition-all">
              <ArrowLeft size={18} />
            </button>
            <div>
              <p className="font-mono text-xs tracking-widest text-primary-foreground/50 uppercase">Vista previa</p>
              <h1 className="font-serif font-bold text-lg text-primary-foreground leading-tight">Reporte de Traspaso</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-all"
            >
              <Download size={14} /> Descargar PDF
            </button>
            <button
              onClick={() => setView("admin-report")}
              className="flex items-center gap-2 bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-all"
            >
              <RefreshCw size={14} /> Regenerar
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto py-8 px-4">
        <div className="bg-card shadow-xl rounded-xl overflow-hidden print:shadow-none print:rounded-none">
          {/* Report header */}
          <div className="bg-primary text-primary-foreground px-10 py-8">
            <div className="flex items-center gap-6">
              <img
                src="/assets/logo-empresa.avif"
                alt="Logo"
                className="h-14 w-auto brightness-0 invert object-contain flex-shrink-0"
              />
              <div className="flex-1 text-center">
                <p className="font-serif text-2xl font-bold tracking-wide">Databovis</p>
                <p className="font-mono text-sm text-primary-foreground/70 mt-1 uppercase tracking-widest">Reporte de Traspaso — Guachera</p>
                <div className="mt-3 h-px bg-primary-foreground/20" />
                <p className="font-mono text-xs text-primary-foreground/50 mt-3 uppercase tracking-widest">Campo "La Mascota" · Julio 2026</p>
              </div>
            </div>
          </div>

          {/* Sections */}
          <div className="px-10 py-8 space-y-8">
            {sections.map(({ title, rows }) => (
              <div key={title}>
                <div className="flex items-center gap-3 mb-3">
                  <p className="font-mono text-sm font-bold uppercase tracking-widest text-foreground whitespace-nowrap">{title}</p>
                  <div className="flex-1 h-px bg-border" />
                </div>
                <div className="space-y-2.5">
                  {rows.map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between text-sm">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-mono font-semibold text-foreground tabular-nums">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Alerts section */}
            <div>
              <div className="flex items-center gap-3 mb-3">
                <p className="font-mono text-sm font-bold uppercase tracking-widest text-foreground whitespace-nowrap">5. ALERTAS</p>
                <div className="flex-1 h-px bg-border" />
              </div>
              <div className="space-y-2.5">
                {alertRows.map((a, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-amber-800">
                    <AlertTriangle size={14} className="mt-0.5 flex-shrink-0 text-amber-600" />
                    <span>{a}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-border space-y-0.5">
              <p className="font-mono text-xs text-muted-foreground">Reporte generado: {new Date().toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
              <p className="font-mono text-xs text-muted-foreground">Generado por: {currentUser?.nombre}</p>
              <p className="font-mono text-xs text-muted-foreground">Databovis v1.0 — Sistema de Gestión Ganadera</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
