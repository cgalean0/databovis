import type { Ternero } from "../../../types";
import type { PeriodoAdmin } from "../../../utils/adminMetrics";
import {
  calcularMorbilidad,
  calcularMortalidad,
  muertesPorEtapaInterna,
  muertesPorSemanaDeVida,
  proyeccionDesleche,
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
import { MuertesSemanaChart, RankingCausas } from "./AdminHealthCharts";

function mortalidadEtapa(
  terneros: Ternero[],
  periodo: PeriodoAdmin,
  etapa: "PREPARTO" | "GUACHERA"
) {
  const mortalidad = calcularMortalidad(terneros, etapa, periodo);
  const morbilidad = calcularMorbilidad(terneros, etapa, periodo);
  return { mortalidad, morbilidad };
}

export default function AdminHealthStages({
  terneros,
  periodo,
}: {
  terneros: Ternero[];
  periodo: PeriodoAdmin;
}) {
  const preparto = mortalidadEtapa(terneros, periodo, "PREPARTO");
  const guachera = mortalidadEtapa(terneros, periodo, "GUACHERA");
  const semanas = muertesPorSemanaDeVida(terneros, periodo);
  const etapasInternas = muertesPorEtapaInterna(terneros, periodo);
  const desleche = proyeccionDesleche(terneros);

  return (
    <section className="space-y-4">
      <div>
        <p className="font-serif text-xl text-foreground">Detalle por etapa</p>
        <p className="text-sm text-muted-foreground">
          Denominadores distintos y distribución por edad desde el nacimiento.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <article className="bg-card border border-border rounded-xl p-5">
          <p className="font-serif text-base text-foreground">Pre-parto</p>
          <p className="font-serif text-4xl text-foreground mt-3">
            {preparto.mortalidad.porcentaje}%
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Nacieron {preparto.mortalidad.base} / Murieron {preparto.mortalidad.muertos}
          </p>
          <div className="mt-5">
            <p className="text-xs font-medium text-muted-foreground mb-3">Causas de muerte</p>
            <RankingCausas ranking={preparto.morbilidad.ranking} />
          </div>
        </article>

        <article className="bg-card border border-border rounded-xl p-5">
          <p className="font-serif text-base text-foreground">Guachera</p>
          <p className="font-serif text-4xl text-foreground mt-3">
            {guachera.mortalidad.porcentaje}%
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Ingresaron {guachera.mortalidad.base} / Murieron {guachera.mortalidad.muertos}
          </p>
          <div className="mt-5">
            <p className="text-xs font-medium text-muted-foreground mb-3">Causas de muerte</p>
            <RankingCausas ranking={guachera.morbilidad.ranking} />
          </div>
        </article>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <article className="bg-card border border-border rounded-xl p-5">
          <div className="mb-4">
            <p className="font-serif text-base text-foreground">Muertes por semanas de vida</p>
            <p className="text-xs text-muted-foreground">Pre-parto y Guachera por edad al morir</p>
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

      <article className="bg-card border border-border rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <p className="font-serif text-base text-foreground">Proyección de deslechado</p>
            <p className="text-xs text-muted-foreground">Regla fija: 56 días desde el ingreso</p>
          </div>
          <p className="text-sm font-mono text-foreground">
            Próximos 30 días: <strong>{desleche.proximos30Dias}</strong>
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {desleche.semanas.map((semana) => (
            <div key={semana.etiqueta} className="border border-border rounded-lg p-3">
              <p className="text-xs text-muted-foreground">{semana.etiqueta}</p>
              <p className="font-serif text-2xl text-foreground mt-1">{semana.cantidad}</p>
              <p className="text-[11px] text-muted-foreground mt-1">{semana.rangoDias}</p>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
