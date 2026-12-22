import type { Ternero } from "../../../types";
import type { PeriodoAdmin } from "../../../utils/adminMetrics";
import {
  calcularMorbilidad,
  compararMortalidad,
  describirVariacion,
  muertesPorEtapaInterna,
  muertesPorSemanaDeVida,
} from "../../../utils/adminMetrics";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MuertesSemanaChart, RankingCausas, VariacionMortalidad } from "./AdminHealthCharts";

type EtapaDetalle = "PREPARTO" | "GUACHERA" | "RECRIA";

const ETAPAS: ReadonlyArray<{ etapa: EtapaDetalle; titulo: string }> = [
  { etapa: "PREPARTO", titulo: "Pre-parto" },
  { etapa: "GUACHERA", titulo: "Guachera" },
  { etapa: "RECRIA", titulo: "Recría" },
];

function TarjetaEtapa({
  terneros,
  periodo,
  etapa,
  titulo,
}: {
  terneros: Ternero[];
  periodo: PeriodoAdmin;
  etapa: EtapaDetalle;
  titulo: string;
}) {
  const { actual, variacionPuntos } = compararMortalidad(terneros, etapa, periodo);
  const { ranking } = calcularMorbilidad(terneros, etapa, periodo);
  return (
    <article className="bg-card border border-border rounded-xl p-5">
      <p className="font-serif text-base text-foreground">{titulo}</p>
      <p className="font-serif text-4xl text-foreground mt-3">{actual.porcentaje}%</p>
      <p className="text-xs text-muted-foreground mt-1">
        {actual.etiquetaBase} {actual.base} / Murieron {actual.muertos}
      </p>
      <VariacionMortalidad variacion={describirVariacion(variacionPuntos)} />
      <div className="mt-5">
        <p className="text-xs font-medium text-muted-foreground mb-3">Causas de muerte</p>
        <RankingCausas ranking={ranking} />
      </div>
    </article>
  );
}

export default function AdminHealthStages({
  terneros,
  periodo,
}: {
  terneros: Ternero[];
  periodo: PeriodoAdmin;
}) {
  const semanas = muertesPorSemanaDeVida(terneros, periodo);
  const etapasInternas = muertesPorEtapaInterna(terneros, periodo);

  return (
    <section className="space-y-4">
      <div>
        <p className="font-serif text-xl text-foreground">Detalle por etapa</p>
        <p className="text-sm text-muted-foreground">
          Denominadores distintos y distribución por edad desde el nacimiento.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {ETAPAS.map(({ etapa, titulo }) => (
          <TarjetaEtapa key={etapa} terneros={terneros} periodo={periodo} etapa={etapa} titulo={titulo} />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <article className="bg-card border border-border rounded-xl p-5">
          <div className="mb-4">
            <p className="font-serif text-base text-foreground">Muertes por semanas de vida</p>
            <p className="text-xs text-muted-foreground">Pre-parto, Guachera y Recría por edad al morir</p>
          </div>
          <MuertesSemanaChart filas={semanas} />
        </article>

        <article className="bg-card border border-border rounded-xl p-5">
          <p className="font-serif text-base text-foreground mb-4">Dificultad por etapa interna</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={etapasInternas} layout="vertical" margin={{ left: 18, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(44,30,9,0.07)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#6B5F4A" }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="etiqueta"
                  width={110}
                  tick={{ fontSize: 11, fill: "#6B5F4A" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar dataKey="muertes" name="Muertes" fill="#dc2626" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>
    </section>
  );
}
