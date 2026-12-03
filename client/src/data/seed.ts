import type { StockItem } from "../types/stock";
import type { ProductoFarmacia, MovimientoFarmacia } from "../types/farmacia";
import type { Usuario, Ternero } from "../types/ternero";

export const STOCK_INICIAL: StockItem[] = [
  { id: "s1", categoria: "Alimentación", nombre: "Bolsas de sustituto lácteo", cantidad: 50, unidad: "unidades", nivelMinimo: 10 },
  { id: "s2", categoria: "Alimentación", nombre: "Alimento balanceado", cantidad: 200, unidad: "kg", nivelMinimo: 50 },
  { id: "s3", categoria: "Bienestar", nombre: "Baldes", cantidad: 30, unidad: "unidades", nivelMinimo: 5 },
  { id: "s4", categoria: "Bienestar", nombre: "Virutas", cantidad: 100, unidad: "kg", nivelMinimo: 20 },
  { id: "s5", categoria: "Bienestar", nombre: "Capitas / Mantas", cantidad: 40, unidad: "unidades", nivelMinimo: 10 },
  { id: "s6", categoria: "Sanitización", nombre: "Bolsas de cal", cantidad: 25, unidad: "unidades", nivelMinimo: 5 },
  { id: "s7", categoria: "Sanitización", nombre: "Pastillas de cloro", cantidad: 100, unidad: "unidades", nivelMinimo: 20 },
  { id: "s8", categoria: "Sanitización", nombre: "Elementos de limpieza de agua", cantidad: 15, unidad: "unidades", nivelMinimo: 3 },
];

export const CATEGORIAS: {
  key: StockItem["categoria"];
  label: string;
  icon: string;
}[] = [
  { key: "Alimentación", label: "Alimentación", icon: "🍽️" },
  { key: "Bienestar", label: "Bienestar", icon: "🧹" },
  { key: "Sanitización", label: "Sanitización", icon: "🧼" },
];

export const PRODUCTOS_FARMACIA_INICIALES: ProductoFarmacia[] = [
  { id: "pf1", nombre: "Metacam 10%", categoria: "Medicamentos", presentacion: "Frasco x 15 ml", concentracion: "10%", unidadMedida: "ml", stockActual: 15, stockMinimo: 5, lote: "MT-2026-01", fechaVencimiento: "2026-12-15", proveedor: "Laboratorios X", observaciones: "Requiere cadena de frío (2-8°C)", activo: true },
  { id: "pf2", nombre: "ATB (Antibiótico)", categoria: "Medicamentos", presentacion: "Frasco x 50 ml", concentracion: "10%", unidadMedida: "ml", stockActual: 12, stockMinimo: 5, lote: "ATB-2026-02", fechaVencimiento: "2027-03-10", proveedor: "Laboratorios Y", observaciones: "Uso intramuscular", activo: true },
  { id: "pf3", nombre: "Dexametasona", categoria: "Medicamentos", presentacion: "Frasco x 20 ml", concentracion: "4 mg/ml", unidadMedida: "ml", stockActual: 8, stockMinimo: 3, lote: "DXM-2026-01", fechaVencimiento: "2027-01-20", proveedor: "", observaciones: "", activo: true },
  { id: "pf4", nombre: "Vitaminas ADE", categoria: "Medicamentos", presentacion: "Frasco x 100 ml", concentracion: "", unidadMedida: "ml", stockActual: 20, stockMinimo: 10, lote: "VIT-2026-03", fechaVencimiento: "2027-06-01", proveedor: "", observaciones: "Vía oral", activo: true },
  { id: "pf5", nombre: "Antiparasitario", categoria: "Medicamentos", presentacion: "Frasco x 50 ml", concentracion: "5%", unidadMedida: "ml", stockActual: 3, stockMinimo: 5, lote: "ANTI-2026-01", fechaVencimiento: "2026-11-30", proveedor: "", observaciones: "Requiere receta", activo: true },
  { id: "pf6", nombre: "Jeringas 10 ml", categoria: "Insumos de aplicación", presentacion: "Caja x 100 unidades", concentracion: "", unidadMedida: "und", stockActual: 40, stockMinimo: 10, lote: "JER-2026-01", fechaVencimiento: "", proveedor: "Descartables SRL", observaciones: "Luer slip", activo: true },
  { id: "pf7", nombre: "Agujas 18G", categoria: "Insumos de aplicación", presentacion: "Caja x 100 unidades", concentracion: "", unidadMedida: "und", stockActual: 25, stockMinimo: 10, lote: "AG-2026-01", fechaVencimiento: "", proveedor: "", observaciones: "", activo: true },
  { id: "pf8", nombre: "Catéteres IV 22G", categoria: "Insumos de aplicación", presentacion: "Caja x 50 unidades", concentracion: "", unidadMedida: "und", stockActual: 8, stockMinimo: 10, lote: "CAT-2026-01", fechaVencimiento: "2027-12-01", proveedor: "", observaciones: "", activo: true },
  { id: "pf9", nombre: "Sondas Nasogástricas", categoria: "Insumos de aplicación", presentacion: "Caja x 20 unidades", concentracion: "", unidadMedida: "und", stockActual: 15, stockMinimo: 5, lote: "SNG-2026-01", fechaVencimiento: "2028-01-01", proveedor: "", observaciones: "Calibre 12 Fr", activo: true },
  { id: "pf10", nombre: "Gasas Estériles", categoria: "Material de curación", presentacion: "Paquete x 10 unidades", concentracion: "", unidadMedida: "und", stockActual: 25, stockMinimo: 20, lote: "GAS-2026-01", fechaVencimiento: "", proveedor: "", observaciones: "", activo: true },
  { id: "pf11", nombre: "Vendas Elásticas", categoria: "Material de curación", presentacion: "Unidad x 5 m", concentracion: "", unidadMedida: "und", stockActual: 3, stockMinimo: 5, lote: "VEN-2026-01", fechaVencimiento: "", proveedor: "", observaciones: "Ancho 10 cm", activo: true },
  { id: "pf12", nombre: "Alcohol 70°", categoria: "Material de curación", presentacion: "Frasco x 500 ml", concentracion: "70°", unidadMedida: "ml", stockActual: 2, stockMinimo: 1, lote: "ALC-2026-01", fechaVencimiento: "2027-06-01", proveedor: "", observaciones: "", activo: false },
  { id: "pf13", nombre: "Povidona Yodada", categoria: "Material de curación", presentacion: "Frasco x 250 ml", concentracion: "10%", unidadMedida: "ml", stockActual: 200, stockMinimo: 100, lote: "POV-2026-01", fechaVencimiento: "2027-08-01", proveedor: "", observaciones: "", activo: true },
  { id: "pf14", nombre: "Termómetro Digital", categoria: "Equipamiento", presentacion: "Unidad", concentracion: "", unidadMedida: "und", stockActual: 3, stockMinimo: 2, lote: "TERM-2026-01", fechaVencimiento: "", proveedor: "", observaciones: "", activo: true },
  { id: "pf15", nombre: "Estetoscopio", categoria: "Equipamiento", presentacion: "Unidad", concentracion: "", unidadMedida: "und", stockActual: 1, stockMinimo: 1, lote: "EST-2026-01", fechaVencimiento: "", proveedor: "", observaciones: "", activo: true },
  { id: "pf16", nombre: "Mamaderas", categoria: "Insumos de calostro", presentacion: "Unidad x 1 litro", concentracion: "", unidadMedida: "und", stockActual: 6, stockMinimo: 5, lote: "MAM-2026-01", fechaVencimiento: "", proveedor: "", observaciones: "Capacidad 1 litro", activo: true },
  { id: "pf17", nombre: "Sondas de Calostro", categoria: "Insumos de calostro", presentacion: "Caja x 10 unidades", concentracion: "", unidadMedida: "und", stockActual: 12, stockMinimo: 5, lote: "SC-2026-01", fechaVencimiento: "2028-01-01", proveedor: "", observaciones: "Calibre 18 Fr", activo: true },
];

export const MOVIMIENTOS_INICIALES: MovimientoFarmacia[] = [
  { id: "mf1", productoId: "pf1", tipo: "ENTRADA", cantidad: 15, unidadMedida: "ml", stockAnterior: 0, stockNuevo: 15, destino: "Compra inicial", observacion: "Lote MT-2026-01", createdAt: "2026-07-01T09:00:00" },
  { id: "mf2", productoId: "pf1", tipo: "SALIDA", cantidad: 3, unidadMedida: "ml", stockAnterior: 15, stockNuevo: 12, destino: "Ternero T-003", observacion: "", createdAt: "2026-07-05T10:30:00" },
  { id: "mf3", productoId: "pf6", tipo: "ENTRADA", cantidad: 50, unidadMedida: "und", stockAnterior: 0, stockNuevo: 50, destino: "Compra inicial", observacion: "", createdAt: "2026-07-01T09:00:00" },
];

export const USUARIOS: Record<string, Usuario> = {
  "partero@campo.com": { email: "partero@campo.com", nombre: "Ramón Sosa", rol: "PARTERO", password: "demo123" },
  "veterinario@campo.com": { email: "veterinario@campo.com", nombre: "Dr. Marcos Villalba", rol: "VETERINARIO", password: "demo123" },
  "admin@campo.com": { email: "admin@campo.com", nombre: "Santiago Peralta", rol: "ADMIN", password: "demo123" },
};

export const SEED: Ternero[] = [
  { id: "T-001", botonIdentificatorio: "12345-0987654321", caravana: "1234567890", fechaNacimiento: "2026-07-05T06:30:00", horaParto: "06:30", tipoParto: "A1", vacaMadre: "VCA-147", peso: 38, sexo: "M", estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false, calostrado: true, calidadCalostro: "Buena", horaCalostrado: "07:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "", estadoPreparto: "EN_REVISION", creadoPor: "partero@campo.com", fechaCreacion: "2026-07-05T07:15:00" },
  { id: "T-002", botonIdentificatorio: "12345-0987654322", caravana: "1234", fechaNacimiento: "2026-07-04T14:20:00", horaParto: "14:20", tipoParto: "A1", vacaMadre: "VCA-089", peso: 34, sexo: "H", estadoGeneral: "Deprimido", colorMucosas: "Pálido", reflejoSuccion: "Débil", dificultadRespiratoria: true, debilidad: true, malformaciones: false, partoDistocico: true, calostrado: true, calidadCalostro: "Buena", horaCalostrado: "07:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "", estadoPreparto: "LISTO", creadoPor: "partero@campo.com", fechaCreacion: "2026-07-04T15:00:00" },
  { id: "T-003", botonIdentificatorio: "12345-0987654323", caravana: "1234567892", fechaNacimiento: "2026-07-04T08:45:00", horaParto: "08:45", tipoParto: "A1", vacaMadre: "VCA-223", peso: 41, sexo: "M", estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false, calostrado: true, calidadCalostro: "Buena", horaCalostrado: "07:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "", estadoPreparto: "INGRESADO", fechaIngresoGuachera: "2026-07-04T18:30:00", etapaActual: "RECIBIDOR", historialEtapas: [{ fecha: "2026-07-04T18:30:00", usuario: "veterinario@campo.com", desde: null, hasta: "RECIBIDOR" }], creadoPor: "partero@campo.com", fechaCreacion: "2026-07-04T09:10:00" },
  { id: "T-004", botonIdentificatorio: "12345-0987654324", caravana: "4321", fechaNacimiento: "2026-07-03T21:10:00", horaParto: "21:10", tipoParto: "F", vacaMadre: "VCA-312", peso: 29, sexo: "H", estadoGeneral: "Crítico", colorMucosas: "Cianótico", reflejoSuccion: "Ausente", dificultadRespiratoria: true, debilidad: true, malformaciones: true, partoDistocico: true, calostrado: false, calidadCalostro: "", horaCalostrado: "", tratamientosPreparto: [], seParaNormal: false, dificultadesPararse: "Dificultad severa para incorporarse. Requiere asistencia.", estadoPreparto: "NO_LISTO", creadoPor: "partero@campo.com", fechaCreacion: "2026-07-03T21:45:00" },
  { id: "T-005", botonIdentificatorio: "12345-0987654325", caravana: "5678", fechaNacimiento: "2026-07-06T03:15:00", horaParto: "03:15", tipoParto: "A1", vacaMadre: "VCA-078", peso: 36, sexo: "H", estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false, calostrado: true, calidadCalostro: "Buena", horaCalostrado: "04:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "", estadoPreparto: "EN_REVISION", creadoPor: "partero@campo.com", fechaCreacion: "2026-07-06T03:50:00" },
  { id: "T-006", botonIdentificatorio: "12345-0987654326", caravana: "1234567895", fechaNacimiento: "2026-07-05T16:40:00", horaParto: "16:40", tipoParto: "A1", vacaMadre: "VCA-195", peso: 43, sexo: "M", estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false, calostrado: true, calidadCalostro: "Buena", horaCalostrado: "17:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "", estadoPreparto: "LISTO", creadoPor: "partero@campo.com", fechaCreacion: "2026-07-05T17:00:00" },
  { id: "T-007", botonIdentificatorio: "12345-0987654327", caravana: "1234567896", fechaNacimiento: "2026-07-02T11:25:00", horaParto: "11:25", tipoParto: "A1", vacaMadre: "VCA-401", peso: 37, sexo: "M", estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false, calostrado: true, calidadCalostro: "Buena", horaCalostrado: "12:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "", estadoPreparto: "INGRESADO", fechaIngresoGuachera: "2026-07-03T08:00:00", etapaActual: "RECIBIDOR", historialEtapas: [{ fecha: "2026-07-03T08:00:00", usuario: "veterinario@campo.com", desde: null, hasta: "RECIBIDOR" }], creadoPor: "partero@campo.com", fechaCreacion: "2026-07-02T12:00:00" },
  { id: "T-008", botonIdentificatorio: "12345-0987654328", caravana: "8765", fechaNacimiento: "2026-07-06T05:50:00", horaParto: "05:50", tipoParto: "A1", vacaMadre: "VCA-267", peso: 32, sexo: "H", estadoGeneral: "Deprimido", colorMucosas: "Pálido", reflejoSuccion: "Débil", dificultadRespiratoria: false, debilidad: true, malformaciones: false, partoDistocico: false, calostrado: false, calidadCalostro: "", horaCalostrado: "", tratamientosPreparto: [{ medicamento: "NIKETAMIDA", horaAplicacion: "06:00" }], seParaNormal: true, dificultadesPararse: "", estadoPreparto: "EN_REVISION", creadoPor: "partero@campo.com", fechaCreacion: "2026-07-06T06:10:00" },
];
