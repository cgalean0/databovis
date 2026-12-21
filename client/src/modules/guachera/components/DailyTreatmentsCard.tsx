import { ChevronRight, AlertTriangle } from "lucide-react";

export interface DailyTreatmentsSummary {
  pendingCount: number;
  overdueCount: number;
  appliedCount: number;
  totalCount: number;
  nextTime?: string | null;
  animalsCount: number;
  applicationsCount: number;
}

interface DailyTreatmentsCardProps {
  summary: DailyTreatmentsSummary;
  onOpenClinica: () => void;
}

export function DailyTreatmentsCard({
  summary,
  onOpenClinica,
}: DailyTreatmentsCardProps) {
  const {
    pendingCount,
    overdueCount,
    appliedCount,
    totalCount,
    nextTime,
    animalsCount,
    applicationsCount,
  } = summary;

  const progressPct =
    totalCount > 0 ? Math.min(100, Math.max(0, (appliedCount / totalCount) * 100)) : 0;

  return (
    <button
      type="button"
      onClick={onOpenClinica}
      className="group mb-4 w-full rounded-[22px] bg-[#243817] p-5 text-left text-[#f4f1e6] shadow-sm transition-colors hover:bg-[#2b421c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9bc84]"
    >
      {/* Fila superior: label + pill de atrasados */}
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbd0b9]">
          Tratamientos de hoy
        </span>

        {overdueCount > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f2d6d0] px-3 py-1 font-mono text-xs font-bold text-[#9e2a22] tabular-nums">
            <AlertTriangle size={13} strokeWidth={2.2} />
            {overdueCount} {overdueCount === 1 ? "atrasado" : "atrasados"}
          </span>
        )}
      </div>

      {/* Fila principal: número serif + etiqueta + CTA circular */}
      <div className="mt-3 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <span className="font-serif text-[44px] font-bold leading-none text-[#f7f4eb] tabular-nums">
            {pendingCount}
          </span>
          <span className="text-[19px] font-medium text-[#e3e5d8]">
            {pendingCount === 1 ? "pendiente" : "pendientes"}
          </span>
        </div>

        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f4f1e6] text-[#243817] transition-transform group-hover:translate-x-0.5"
        >
          <ChevronRight size={20} strokeWidth={2.2} />
        </span>
      </div>

      {/* Barra de progreso */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#3a4f29]">
        <div
          className="h-full rounded-full bg-[#d8c47a] transition-[width] duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Metadata inferior */}
      <p className="mt-3 text-[13px] leading-snug text-[#c8ceb8] tabular-nums">
        {appliedCount} de {totalCount} aplicados
        {nextTime ? ` · Próximo ${nextTime}` : ""} · {animalsCount}{" "}
        {animalsCount === 1 ? "animal" : "animales"}, {applicationsCount}{" "}
        {applicationsCount === 1 ? "aplicación" : "aplicaciones"}
      </p>
    </button>
  );
}
