import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAdminHealthData } from "../../admin";
import { ApiRequestError } from "../../../api/calves";
import { listTreatmentsByArea, type TreatmentJson } from "../../../api/treatments";
import {
  calcularMorbilidad,
  calcularMortalidad,
  rangoPeriodo,
  type PeriodoAdmin,
} from "../../../utils/adminMetrics";
import type { Immunity } from "../hooks/useImmunity";
import { IMMUNITY_LEVELS, summarizeImmunity } from "../domain/immunity";
import { guacheraDeathsByMonth, topDiseases, weaningSummary } from "../domain/dashboard";
import { LEVEL_CLS } from "../components/ImmunityCard";

type Periodo = Extract<PeriodoAdmin, "mensual" | "anual">;

const PERIODO_LABEL: Record<Periodo, string> = { mensual: "Último mes", anual: "Último año" };

const LEVEL_BAR: Record<string, string> = {
  EXCELENTE: "bg-emerald-500",
  BUENA: "bg-lime-500",
  REGULAR: "bg-amber-500",
  MALA: "bg-red-500",
};

interface GuacheraDashboardProps {
  immunity: Immunity;
  onBack: () => void;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h3 className="mb-3 font-serif text-lg text-foreground">{title}</h3>
      {children}
    </section>
  );
}

function Kpi({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-foreground">{value}</p>
      {detail ? <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p> : null}
    </div>
  );
}

function RankingBars({ rows, empty }: { rows: { label: string; value: number; detail?: string }[]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ol className="space-y-2">
      {rows.slice(0, 6).map((row) => (
        <li key={row.label}>
          <div className="flex justify-between gap-2 text-sm">
            <span className="truncate">{row.label}</span>
            <span className="shrink-0 font-mono tabular-nums">
              {row.value}
              {row.detail ? <span className="text-muted-foreground"> · {row.detail}</span> : null}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-[#1f5d42]" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Whole state of the guachera for its vet (feature 027 S2). */
export default function GuacheraDashboard({ immunity, onBack }: GuacheraDashboardProps) {
  const [periodo, setPeriodo] = useState<Periodo>("mensual");
  const health = useAdminHealthData();
  const [treatments, setTreatments] = useState<TreatmentJson[]>([]);
  const [treatmentsError, setTreatmentsError] = useState<string | null>(null);
  const [treatmentsKey, setTreatmentsKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setTreatmentsError(null);
    listTreatmentsByArea("GUACHERA")
      .then((list) => !cancelled && setTreatments(list))
      .catch((e) => {
        if (!cancelled) {
          setTreatmentsError(e instanceof ApiRequestError ? e.message : "No se pudieron cargar los tratamientos.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [treatmentsKey]);

  const now = useMemo(() => new Date(), []);
  const range = useMemo(() => rangoPeriodo(periodo, now), [periodo, now]);

  // Calves that entered guachera, born in the period: the immunity cohort.
  const cohort = useMemo(
    () =>
      health.terneros
        .filter((t) => t.fechaIngresoGuachera)
        .filter((t) => {
          const born = new Date(t.fechaNacimiento).getTime();
          return born >= range.desde.getTime() && born < range.hasta.getTime();
        })
        .map((t) => ({ id: t.id, birthDateTime: t.fechaNacimiento })),
    [health.terneros, range],
  );
  const immunitySummary = useMemo(
    () => summarizeImmunity(cohort, immunity.records, now),
    [cohort, immunity.records, now],
  );
  const monthly = calcularMortalidad(health.terneros, "GUACHERA", "mensual", now);
  const yearly = calcularMortalidad(health.terneros, "GUACHERA", "anual", now);
  const weaning = weaningSummary(health.terneros, range);
  const causes = calcularMorbilidad(health.terneros, "GUACHERA", periodo, now).ranking;
  const deathsByMonth = guacheraDeathsByMonth(health.terneros, now.getFullYear());
  const diseases = useMemo(
    () =>
      topDiseases(
        treatments.filter((t) => {
          const ms = new Date(t.startedAt).getTime();
          return ms >= range.desde.getTime() && ms < range.hasta.getTime();
        }),
      ),
    [treatments, range],
  );

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver a Guachera"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card hover:bg-muted"
          >
            <ArrowLeft size={18} />
          </button>
          <h2 className="font-serif text-2xl text-foreground">Tablero de la guachera</h2>
        </div>
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Período" className="flex rounded-xl border border-border bg-card p-1">
            {(Object.keys(PERIODO_LABEL) as Periodo[]).map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={periodo === p}
                onClick={() => setPeriodo(p)}
                className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${
                  periodo === p ? "bg-[#1f5d42] text-white" : "text-muted-foreground"
                }`}
              >
                {PERIODO_LABEL[p]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              health.reload();
              void immunity.refresh();
              setTreatmentsKey((key) => key + 1);
            }}
            aria-label="Actualizar"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card hover:bg-muted"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div role="status" aria-live="polite" className="space-y-2">
        {health.loading ? <p className="text-sm text-muted-foreground">Cargando indicadores…</p> : null}
        {[health.error, health.warning, immunity.error, treatmentsError].filter(Boolean).map((message) => (
          <p key={message} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {message}
          </p>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Muertes del mes"
          value={String(monthly.muertos)}
          detail={`${monthly.porcentaje} % de ${monthly.base} ingresos`}
        />
        <Kpi
          label="Muertes del año"
          value={String(yearly.muertos)}
          detail={`${yearly.porcentaje} % de ${yearly.base} ingresos`}
        />
        <Kpi
          label="Desleches exitosos"
          value={String(weaning.weaned)}
          detail={
            weaning.successPercent == null
              ? PERIODO_LABEL[periodo]
              : `${weaning.successPercent} % de éxito · ${PERIODO_LABEL[periodo].toLowerCase()}`
          }
        />
        <Kpi
          label="Falla de inmunidad"
          value={immunitySummary.failurePercent == null ? "—" : `${immunitySummary.failurePercent} %`}
          detail={`${immunitySummary.measured} medidos · ${PERIODO_LABEL[periodo].toLowerCase()}`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Inmunidad de los terneros">
          <ul className="space-y-2">
            {IMMUNITY_LEVELS.map(({ level, label, range: brixRange }) => {
              const count = immunitySummary.byLevel[level];
              const pct = immunitySummary.measured ? Math.round((count / immunitySummary.measured) * 100) : 0;
              return (
                <li key={level}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${LEVEL_CLS[level]}`}>
                      {label} <span className="font-normal">{brixRange}</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {count} · {pct} %
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-muted">
                    <div className={`h-2 rounded-full ${LEVEL_BAR[level]}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            {immunitySummary.due} para medir ahora (24 a 48 h) · {immunitySummary.missed} sin medición
          </p>
        </Card>

        <Card title={`Muertes por mes · ${now.getFullYear()}`}>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deathsByMonth} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => [value, "Muertes"]} />
                <Bar dataKey="deaths" fill="#9b2c2c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Causas de muerte más comunes">
          <RankingBars
            rows={causes.map((c) => ({ label: c.etiqueta, value: c.cantidad }))}
            empty="Sin muertes con causa en el período."
          />
        </Card>

        <Card title="Enfermedades más repetidas">
          <RankingBars
            rows={diseases.map((d) => ({
              label: d.label,
              value: d.cases,
              detail: `${d.calves} ${d.calves === 1 ? "ternero" : "terneros"}`,
            }))}
            empty="Sin tratamientos en el período."
          />
        </Card>
      </div>
    </div>
  );
}
