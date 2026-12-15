import { CalendarDays, HeartPulse, TrendingDown, Users } from "lucide-react";

import type { Ternero } from "../../../types";
import type { PeriodoAdmin } from "../../../utils/adminMetrics";
import {
  calcularMorbilidad,
  compararMortalidad,
  curvaSupervivencia,
  proyeccionDesleche,
} from "../../../utils/adminMetrics";
import { CurvaSupervivenciaChart, RankingCausas } from "./AdminHealthCharts";

export default function AdminHealthGeneral({
  terneros,
  periodo,
}: {
  terneros: Ternero[];
  periodo: PeriodoAdmin;
}) {
  const mortalidad = compararMortalidad(terneros, "GENERAL", periodo);
  const morbilidad = calcularMorbilidad(terneros, "GENERAL", periodo);
  const supervivencia = curvaSupervivencia(terneros, periodo);
  const desleche = proyeccionDesleche(terneros);

  const variacion = mortalidad.variacionPuntos;
  const variacionTexto =
    variacion === null
      ? "Sin comparación anterior"
      : `${variacion >= 0 ? "+" : ""}${variacion.toFixed(1)} pp vs período anterior`;

  return (
    <section className="space-y-4">
      <div>
        <p className="font-serif text-xl text-foreground">Panorama general</p>
        <p className="text-sm text-muted-foreground">Pre-parto y Guachera, con el período seleccionado.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Mortalidad general</p>
            <TrendingDown size={17} className="text-red-500" />
          </div>
          <p className="font-serif text-4xl text-foreground mt-3">{mortalidad.actual.porcentaje}%</p>
          <p className="text-xs text-muted-foreground mt-2">
            Nacieron {mortalidad.actual.base} / Murieron {mortalidad.actual.muertos}
          </p>
          <p className="text-xs font-medium text-red-700 mt-2">{variacionTexto}</p>
        </article>

        <article className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Morbilidad</p>
            <HeartPulse size={17} className="text-amber-600" />
          </div>
          <p className="font-serif text-4xl text-foreground mt-3">{morbilidad.porcentaje}%</p>
          <p className="text-xs text-muted-foreground mt-2">
            {morbilidad.conCausa} de {morbilidad.base} con causa registrada
          </p>
        </article>

        <article className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Salen esta semana</p>
            <CalendarDays size={17} className="text-emerald-600" />
          </div>
          <p className="font-serif text-4xl text-foreground mt-3">{desleche.salenEstaSemana}</p>
          <p className="text-xs text-muted-foreground mt-2">Según ingreso + 56 días</p>
        </article>

        <article className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Próximos 30 días</p>
            <Users size={17} className="text-blue-600" />
          </div>
          <p className="font-serif text-4xl text-foreground mt-3">{desleche.proximos30Dias}</p>
          <p className="text-xs text-muted-foreground mt-2">Proyección operativa</p>
        </article>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,0.8fr)] gap-4">
        <article className="bg-card border border-border rounded-xl p-5">
          <div className="mb-2">
            <p className="font-serif text-base text-foreground">Curva de supervivencia</p>
            {supervivencia.tramoMayorCaida && (
              <p className="text-xs text-red-700 mt-1">
                Mayor caída: Día {supervivencia.tramoMayorCaida.desdeDia}–{supervivencia.tramoMayorCaida.hastaDia}
                {" "}({supervivencia.tramoMayorCaida.caidaPuntos} pp)
              </p>
            )}
          </div>
          <CurvaSupervivenciaChart puntos={supervivencia.puntos} />
        </article>

        <article className="bg-card border border-border rounded-xl p-5">
          <p className="font-serif text-base text-foreground mb-4">Ranking general de causas</p>
          <RankingCausas ranking={morbilidad.ranking} />
        </article>
      </div>
    </section>
  );
}
