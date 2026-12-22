import { Droplet } from "lucide-react";
import type { ImmunityRecord } from "../adapters/immunityApi";
import {
  IMMUNITY_LABEL,
  WINDOW_LABEL,
  colostrumQuality,
  immunityStatus,
  type ImmunityLevel,
} from "../domain/immunity";

/** Badge colors of each immunity level, shared with the dashboard. */
export const LEVEL_CLS: Record<ImmunityLevel, string> = {
  EXCELENTE: "border-emerald-300 bg-emerald-50 text-emerald-800",
  BUENA: "border-lime-300 bg-lime-50 text-lime-800",
  REGULAR: "border-amber-300 bg-amber-50 text-amber-800",
  MALA: "border-red-300 bg-red-50 text-red-800",
};

interface ImmunityCardProps {
  birthDateTime: string;
  colostrumBrix?: number | null;
  record?: ImmunityRecord;
  /** Opens the dialog to record the serum Brix; absent when the calf can no longer be measured. */
  onRecord?: () => void;
}

function colostrumText(brix: number | null | undefined): string {
  const quality = colostrumQuality(brix);
  if (quality == null) return "Sin dato";
  return `${brix} % · ${quality === "BUENO" ? "bueno" : "bajo"}`;
}

/** Passive immunity of one calf: colostrum from preparto and serum Brix (feature 027 S1). */
export default function ImmunityCard({ birthDateTime, colostrumBrix, record, onRecord }: ImmunityCardProps) {
  const status = immunityStatus(birthDateTime, record, new Date());

  return (
    <section aria-label="Inmunidad" className="rounded-xl border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Droplet size={13} aria-hidden="true" /> Inmunidad
        </p>
        {status.kind === "MEDIDO" ? (
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${LEVEL_CLS[status.level]}`}>
            {IMMUNITY_LABEL[status.level]}
          </span>
        ) : status.kind === "A_MEDIR" ? (
          <span className="rounded-full border border-blue-300 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
            Medir ahora
          </span>
        ) : status.kind === "SIN_MEDICION" ? (
          <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
            Sin medición
          </span>
        ) : (
          <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
            Medir desde las 24 h
          </span>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Calostro (Brix)</dt>
        <dd className="font-mono text-right">{colostrumText(colostrumBrix)}</dd>
        <dt className="text-muted-foreground">Brix sérico</dt>
        <dd className="font-mono text-right">{record ? `${record.serumBrix} %` : "—"}</dd>
        {status.kind === "MEDIDO" ? (
          <>
            <dt className="text-muted-foreground">Edad al medir</dt>
            <dd className="font-mono text-right">{status.hours} h</dd>
          </>
        ) : null}
      </dl>
      {status.kind === "MEDIDO" && status.window !== "EN_VENTANA" ? (
        <p className="text-xs text-amber-700">
          Fuera de ventana: {WINDOW_LABEL[status.window].toLowerCase()} (se mide entre las 24 y 48 h).
        </p>
      ) : null}
      {onRecord ? (
        <button
          type="button"
          onClick={onRecord}
          className="w-full min-h-10 rounded-lg border border-border text-sm font-semibold hover:bg-muted/50"
        >
          {record ? "Corregir medición" : "Registrar medición"}
        </button>
      ) : null}
    </section>
  );
}
