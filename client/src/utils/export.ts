import type { Ternero, PesosGuachera } from "../types";

export function makeExportAnimal(t: Ternero, pesosGuachera: PesosGuachera[]) {
  const pesoRecord = pesosGuachera.find((p) => p.terneroId === t.id);
  const pesoInicial = pesoRecord?.pesoIngreso ?? null;
  const pesoFinal = pesoRecord?.pesoPreDesleche ?? null;
  let gdp: number | null = null;
  if (
    pesoInicial !== null &&
    pesoFinal !== null &&
    pesoRecord?.fechaIngreso &&
    pesoRecord?.fechaPreDesleche
  ) {
    const dias = Math.round(
      (new Date(pesoRecord.fechaPreDesleche).getTime() -
        new Date(pesoRecord.fechaIngreso).getTime()) /
        86_400_000
    );
    if (dias > 0)
      gdp = Math.round(((pesoFinal - pesoInicial) / dias) * 1000) / 1000;
  }
  return {
    id_interno: t.id,
    senasa_boton: t.botonIdentificatorio || "",
    senasa_caravana: t.caravana || "",
    sexo: t.sexo === "M" ? "Macho" : "Hembra",
    fecha_nacimiento: t.fechaNacimiento.split("T")[0],
    fecha_ingreso_guachera: t.fechaIngresoGuachera?.split("T")[0] || "",
    etapa_egreso: t.etapaActual || "",
    fecha_egreso: new Date().toISOString().split("T")[0],
    peso_inicial: pesoInicial,
    peso_final: pesoFinal,
    ganancia_promedio_diaria: gdp,
    historial_etapas: (t.historialEtapas || []).map((h) => ({
      fecha: h.fecha.split("T")[0],
      usuario: h.usuario,
      desde: h.desde || "(inicio)",
      hasta: h.hasta,
    })),
  };
}

export function downloadJSON(data: any, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadImportTxt(data: any) {
  const lines: string[] = [];
  lines.push(
    "═══════════════════════════════════════════════════════════════"
  );
  lines.push("  COWCONTROL — Historial de Animales Importado");
  lines.push(`  Versión: ${data.version}`);
  lines.push(`  Fecha de exportación original: ${data.fecha_exportacion}`);
  lines.push(`  Área de origen: ${data.area_origen}`);
  lines.push(
    "═══════════════════════════════════════════════════════════════"
  );
  lines.push("");
  for (const a of data.animales) {
    lines.push(`  ID Interno:        ${a.id_interno}`);
    lines.push(`  Botón RF ID:       ${a.senasa_boton || "—"}`);
    lines.push(`  Caravana:          ${a.senasa_caravana || "—"}`);
    lines.push(`  Sexo:              ${a.sexo}`);
    lines.push(`  Nacimiento:        ${a.fecha_nacimiento}`);
    lines.push(`  Ingreso Guachera:  ${a.fecha_ingreso_guachera || "—"}`);
    lines.push(`  Etapa Egreso:      ${a.etapa_egreso}`);
    lines.push(`  Fecha Egreso:      ${a.fecha_egreso}`);
    lines.push(
      `  Peso Inicial:      ${a.peso_inicial !== null ? a.peso_inicial + " kg" : "—"}`
    );
    lines.push(
      `  Peso Final:        ${a.peso_final !== null ? a.peso_final + " kg" : "—"}`
    );
    lines.push(
      `  GDP:               ${a.ganancia_promedio_diaria !== null ? a.ganancia_promedio_diaria.toFixed(3) + " kg/día" : "—"}`
    );
    if (a.historial_etapas && a.historial_etapas.length > 0) {
      lines.push(`  Historial Etapas:`);
      for (const h of a.historial_etapas) {
        lines.push(`    • ${h.fecha} — ${h.desde} → ${h.hasta} (${h.usuario})`);
      }
    }
    if (a.historial_clinico && a.historial_clinico.length > 0) {
      lines.push(`  Historial Clínico:`);
      for (const h of a.historial_clinico) {
        lines.push(`    • ${h.fecha} — ${h.tipo}: ${h.detalle}`);
      }
    }
    lines.push("  ─────────────────────────────────────────────────────────");
  }
  lines.push("");
  lines.push(`  Total de animales: ${data.animales.length}`);
  lines.push(`  Exportado originalmente el: ${data.fecha_exportacion}`);
  lines.push(
    "═══════════════════════════════════════════════════════════════"
  );

  const txt = lines.join("\n");
  const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `importado-${new Date().toISOString().split("T")[0]}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportToCSV(data: Record<string, any>[], filename: string) {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(","),
    ...data.map((row) =>
      headers
        .map((h) => {
          const val = row[h];
          const escaped = String(val ?? "")
            .replace(/"/g, '""')
            .replace(/\n/g, " ");
          return `"${escaped}"`;
        })
        .join(",")
    ),
  ];
  const csv = csvRows.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
