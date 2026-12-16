import type { CalfResponse, CalfSummary } from "../../../api/calves.ts";

type Detalle = Pick<CalfResponse, "id" | "status" | "deathAt" | "exitedAt">;
const TAMANO_LOTE = 8;

// Los resúmenes no contienen las fechas de muerte ni de egreso.
export async function completarRegistros(
  resumenes: readonly CalfSummary[],
  obtenerDetalle: (id: string) => Promise<Detalle>,
  cancelado: () => boolean = () => false
): Promise<(CalfSummary & Partial<Detalle>)[]> {
  const pendientes = resumenes.filter(({ status }) =>
    status === "MUERTO" || status === "EGRESADO_TRANSICION"
  );
  const detalles = new Map<string, Detalle>();
  for (let i = 0; i < pendientes.length && !cancelado(); i += TAMANO_LOTE) {
    const lote = pendientes.slice(i, i + TAMANO_LOTE);
    const resultados = await Promise.allSettled(lote.map(({ id }) => obtenerDetalle(id)));
    resultados.forEach((resultado, indice) => {
      if (resultado.status !== "fulfilled") return;
      const { id, status } = lote[indice];
      if (resultado.value.id === id && resultado.value.status === status) {
        detalles.set(id, resultado.value);
      }
    });
  }

  return resumenes.map(resumen => {
    const detalle = detalles.get(resumen.id);
    return detalle ? { ...resumen, ...detalle } : resumen;
  });
}
