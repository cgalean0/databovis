import { TrendingDown } from "lucide-react";

import type { Ternero } from "../../../types";
import type { PeriodoAdmin } from "../../../utils/adminMetrics";
import {
  distribucionCausas,
  compararMortalidad,
  curvaSupervivencia,
  describirVariacion,
} from "../../../utils/adminMetrics";
import { CurvaSupervivenciaChart, VariacionMortalidad } from "./AdminHealthCharts";

export default function AdminHealthGeneral({
  terneros,
  periodo,
}: {
  terneros: Ternero[];
  periodo: PeriodoAdmin;
}) {
  const corte = new Date();
  const mortalidad = compararMortalidad(terneros, "GENERAL", periodo, corte);
  const causas = distribucionCausas(terneros, periodo, corte);
  const supervivencia = curvaSupervivencia(terneros, periodo);


  return (
    <section className="space-y-4">
      <div>
        <p className="font-serif text-xl text-foreground">Panorama general</p>
        <p className="text-sm text-muted-foreground">Pre-parto, Guachera y Recría, con el período seleccionado.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Mortalidad general</p>
            <TrendingDown size={17} className="text-red-500" />
          </div>
          <p className="font-serif text-4xl text-foreground mt-3">{mortalidad.actual.porcentaje}%</p>
          <p className="text-xs text-muted-foreground mt-2">
            Nacieron {mortalidad.actual.base} / Murieron {mortalidad.actual.muertos}
          </p>
          <VariacionMortalidad variacion={describirVariacion(mortalidad.variacionPuntos)} />
        </article>

        <article className="bg-card border border-border rounded-xl p-5 md:col-span-2">
          <h3 className="font-serif text-base text-foreground">Muertes por causa</h3>
          {causas.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Sin muertes en el período.</p>
          ) : (
            <>
              <p className="mt-1 text-xs text-muted-foreground">
                Porcentaje sobre el total de muertes del período: {mortalidad.actual.muertos}
              </p>
              <ul className="mt-4 space-y-3">
                {causas.map(({ etiqueta, cantidad, porcentaje }) => (
                  <li key={etiqueta}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span>{etiqueta}</span>
                      <span className="shrink-0 tabular-nums">
                        {cantidad} {cantidad === 1 ? "muerte" : "muertes"}
                        <strong className="ml-2">{porcentaje.toLocaleString("es-AR")}%</strong>
                      </span>
                    </div>
                    <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-red-500" style={{ width: `${porcentaje}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>
      </div>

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
    </section>
  );
}
