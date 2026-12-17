import { Calculator, ChevronDown } from "lucide-react";
import { useState } from "react";
import { referencias, subtotalDiarioGuachera, tarifasCompletas } from "../../../data/costReferences";
import { rangoPeriodo, type PeriodoAdmin } from "../../../utils/adminMetrics";
import { calcularCostos, resumirConsumo, type RegistroCosto } from "../../../utils/productionCosts";

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const importe = (valor: number | undefined) =>
  valor === undefined ? "No disponible" : pesos.format(valor);

interface Props {
  registros: readonly RegistroCosto[];
  periodo: PeriodoAdmin;
}

export default function AdminProductionCosts({ registros, periodo }: Props) {
  const [corte] = useState(() => new Date());
  const rango = rangoPeriodo(periodo, corte);
  const resumen = resumirConsumo(registros, rango, subtotalDiarioGuachera);
  const costos = tarifasCompletas ? calcularCostos(registros, rango, tarifasCompletas) : null;

  return (
    <section aria-labelledby="costos-titulo" className="space-y-4 border-t border-border pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <Calculator size={20} aria-hidden="true" className="text-primary" />
        <h2 id="costos-titulo" className="font-serif text-2xl">Costo de producción</h2>
        {resumen && registros.length > 0 && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
            {costos ? "Valores de referencia" : "Estimación parcial"}
          </span>
        )}
      </div>
      {!resumen ? (
        <p role="status" className="rounded-xl border border-border bg-card p-4 text-sm">
          Datos incompletos. No se pueden calcular los costos del período.
        </p>
      ) : registros.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin terneros registrados.</p>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0 space-y-3 rounded-2xl bg-primary p-5 text-primary-foreground md:col-span-2 lg:col-span-1">
              <h3 className="text-sm font-medium">{costos ? "Costo total del período" : "Alimentación en Guachera"}</h3>
              <p className="break-words font-serif text-3xl tabular-nums">{importe(costos?.total ?? resumen.alimentacionGuachera)}</p>
              {costos ? (
                <div className="text-sm">
                  <p>Preparto: {importe(costos.preparto)}</p>
                  <p>Guachera: {importe(costos.guachera)}</p>
                </div>
              ) : (
                <div className="space-y-1 text-sm">
                  <p>Subtotal de leche e iniciador del período</p>
                  <p>{importe(subtotalDiarioGuachera)} por ternero por día</p>
                </div>
              )}
            </div>
            <div className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-5">
              <h3 className="text-sm font-medium">Pérdida por mortalidad</h3>
              <p className="break-words font-serif text-2xl tabular-nums">
                {resumen.muertes === 0 || costos
                  ? importe(costos?.perdidaAcumulada ?? 0)
                  : resumen.muertes === 1 ? "1 muerte" : `${resumen.muertes} muertes`}
              </p>
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>{costos || !resumen.muertes ? `Muertes del período: ${resumen.muertes}` : "Importe pendiente de tarifas"}</p>
                <p>Consumo desde el nacimiento hasta la muerte.</p>
                {costos?.promedioPorMuerte != null && <p>Promedio: {importe(costos.promedioPorMuerte)}</p>}
              </div>
            </div>
            <div className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-5">
              <h3 className="text-sm font-medium">Costo por ternero egresado</h3>
              <p className="break-words font-serif text-2xl tabular-nums">
                {!resumen.egresos ? "Sin egresos en el período" : costos
                  ? importe(costos.costoPorEgreso ?? undefined)
                  : resumen.egresos === 1 ? "1 egreso" : `${resumen.egresos} egresos`}
              </p>
              <div className="space-y-1 text-sm text-muted-foreground">
                {resumen.egresos > 0 && <p>{costos ? `Egresos: ${resumen.egresos}` : "Importe pendiente de tarifas"}</p>}
                <p>Costos del período / terneros egresados = $ por ternero</p>
              </div>
            </div>
          </div>
          {!costos && (
            <p className="text-sm text-muted-foreground">
              Falta validar la alimentación de Preparto, el resto de la dieta de Guachera y la sanidad de ambas etapas.
            </p>
          )}
          <details className="group rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            <summary className="flex cursor-pointer items-center justify-between gap-2 font-medium text-foreground">
              Fuentes y valores de referencia
              <ChevronDown size={16} aria-hidden="true" className="shrink-0 group-open:rotate-180" />
            </summary>
            <p className="mt-2">Costos de referencia tomados de una investigación. Para reflejar costos propios, se deben cargar los datos reales del campo.</p>
            <p>Leche e iniciador: {importe(subtotalDiarioGuachera)} por animal y día. Consulta: {referencias.consulta}.</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2 underline">
              <a href={referencias.leche.fuentePrecio}>Precio de leche · OCLA</a>
              <a href={referencias.iniciador.fuentePrecio}>Precio de iniciador · El Galpón</a>
              <a href={referencias.leche.fuenteConsumo}>Leche · INTA</a>
              <a href={referencias.iniciador.fuenteConsumo}>Iniciador · ALPA</a>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
