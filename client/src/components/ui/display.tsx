import type { EstadoPreparto, EstadoGeneral, EtapaGuachera } from "../../types/ternero";
import { STAGE_META } from "../../utils/stages";

export function StatusPill({ estado }: { estado: EstadoPreparto }) {
  const map: Record<EstadoPreparto, { label: string; cls: string }> = {
    EN_PREPARTO: {
      label: "EN PRE-PARTO",
      cls: "bg-amber-100 text-amber-800 border-amber-300",
    },
    EN_REVISION: {
      label: "EN REVISIÓN",
      cls: "bg-amber-100 text-amber-800 border-amber-300",
    },
    LISTO: {
      label: "LISTO",
      cls: "bg-emerald-100 text-emerald-800 border-emerald-300",
    },
    NO_LISTO: {
      label: "NO LISTO",
      cls: "bg-red-100 text-red-800 border-red-300",
    },
    INGRESADO: {
      label: "INGRESADO",
      cls: "bg-blue-100 text-blue-800 border-blue-300",
    },
    EGRESADO: {
      label: "EGRESADO",
      cls: "bg-slate-100 text-slate-700 border-slate-300",
    },
  };
  const { label, cls } = map[estado];
  return (
    <span
      className={`inline-block font-mono text-xs font-semibold tracking-widest px-2 py-0.5 rounded border ${cls}`}
    >
      {label}
    </span>
  );
}

export function EstadoText({ estado }: { estado: EstadoGeneral }) {
  const cls: Record<EstadoGeneral, string> = {
    Estable: "text-emerald-700",
    Deprimido: "text-amber-700",
    Crítico: "text-red-700",
  };
  return <span className={`font-semibold ${cls[estado]}`}>{estado}</span>;
}

export function StageBadge({ etapa, label }: { etapa: EtapaGuachera; label?: string }) {
  const meta = STAGE_META[etapa];
  if (!meta) return null;
  return (
    <span
      className={`inline-block font-mono text-xs font-semibold tracking-widest px-2 py-0.5 rounded border ${meta.cls}`}
    >
      {label ?? meta.label}
    </span>
  );
}
