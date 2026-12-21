import { ArrowLeft, Download } from "lucide-react";

import type { Ternero, View } from "../../../types";
import { transferReport } from "../data/transferReport.ts";

interface AdminReportProps {
  currentUser: { email: string; nombre: string } | null;
  setView: (v: View) => void;
  /** Calves in guachera today. */
  ingresados: Ternero[];
  /** Calves that already left guachera. */
  egresados: Ternero[];
}

function percent(part: number, total: number): string {
  return total === 0 ? "—" : `${part} (${Math.round((part / total) * 100)} %)`;
}

/** Printable guachera transfer report: only figures computed from the calves in the system (spec 023 S1). */
export default function AdminReport({ currentUser, setView, ingresados, egresados }: AdminReportProps) {
  const report = transferReport(ingresados, egresados);
  const colostrumTotal = report.colostrum.given + report.colostrum.notGiven;
  const weekLabels = ["Días 1–7", "Días 8–14", "Días 15–21", "Días 22–28", "Días 29–31"];
  const sections: { title: string; rows: [string, string][] }[] = [
    {
      title: "1. RESUMEN GENERAL",
      rows: [
        ["Terneros en guachera hoy", String(report.inGuachera)],
        ["Ingresaron este mes", String(report.admittedThisMonth)],
        ["Egresaron este mes", String(report.exitedThisMonth)],
        [
          "Permanencia promedio de los egresados del mes",
          report.averageStayDays === null ? "Sin egresos este mes" : `${report.averageStayDays} días`,
        ],
      ],
    },
    {
      title: "2. INGRESOS DEL MES POR SEMANA",
      rows: report.admissionsByWeek.map((count, index) => [
        weekLabels[index],
        `${count} ${count === 1 ? "ternero" : "terneros"}`,
      ]),
    },
    {
      title: "3. CALOSTRO (TERNEROS EN GUACHERA)",
      rows: [
        ["Calostrados", percent(report.colostrum.given, colostrumTotal)],
        ["Sin calostrado registrado", percent(report.colostrum.notGiven, colostrumTotal)],
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-muted font-sans">
      <header className="bg-primary sticky top-0 z-10 shadow-sm print:hidden">
        <div className="max-w-4xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setView("admin-dashboard")} aria-label="Volver" className="tap-target inline-flex items-center justify-center rounded-full hover:bg-primary-foreground/10 text-primary-foreground/70 hover:text-primary-foreground transition-colors">
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div>
              <p className="font-mono text-xs tracking-widest text-primary-foreground/50 uppercase">Vista previa</p>
              <h1 className="font-serif font-bold text-lg text-primary-foreground leading-tight">Reporte de Traspaso</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <Download size={14} aria-hidden="true" /> Descargar PDF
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
                <p className="font-mono text-xs text-primary-foreground/50 mt-3 uppercase tracking-widest">{report.monthLabel}</p>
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
