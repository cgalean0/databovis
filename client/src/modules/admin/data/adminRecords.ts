import type { CalfResponse, CalfStatus, CalfSummary } from "../../../api/calves.ts";

type Detalle = Pick<CalfResponse, "id" | "status" | "deathAt" | "exitedAt"> & {
  events?: readonly { type: string; at: string }[];
};
/** El detalle completo (fechas y causa de baja, egreso) más el último ingreso a Recría. */
export type Completado = Detalle & { recriaAdmittedAt?: string };
const TAMANO_LOTE = 16;
// Los resúmenes no contienen las fechas de muerte, de egreso ni de ingreso a Recría.
const CON_DETALLE: readonly CalfStatus[] = ["MUERTO", "EGRESADO_TRANSICION", "EN_RECRIA", "EGRESADO_RECRIA"];

export async function completarRegistros(
  resumenes: readonly CalfSummary[],
  obtenerDetalle: (id: string) => Promise<Detalle>,
  cancelado: () => boolean = () => false
): Promise<(CalfSummary & Partial<Completado>)[]> {
  const pendientes = resumenes.filter(({ status }) => CON_DETALLE.includes(status));
  const detalles = new Map<string, Completado>();
  for (let i = 0; i < pendientes.length && !cancelado(); i += TAMANO_LOTE) {
    const lote = pendientes.slice(i, i + TAMANO_LOTE);
    const resultados = await Promise.allSettled(lote.map(({ id }) => obtenerDetalle(id)));
    resultados.forEach((resultado, indice) => {
      if (resultado.status !== "fulfilled") return;
      const { id, status } = lote[indice];
      const detalle = resultado.value;
      if (detalle.id !== id || detalle.status !== status) return;
      const recriaAdmittedAt = detalle.events?.filter((e) => e.type === "RECRIA_ADMITTED").at(-1)?.at;
      detalles.set(id, recriaAdmittedAt ? { ...detalle, recriaAdmittedAt } : detalle);
    });
  }

  return resumenes.map(resumen => {
    const detalle = detalles.get(resumen.id);
    return detalle ? { ...resumen, ...detalle } : resumen;
  });
}
