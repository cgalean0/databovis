// ── Mock Data: 5 animales con historias clínicas completas ─────
// Fechas relativas a "hoy" (demo: simula Junio-Julio 2026)

import type {
  ClinicalAnimalData,
  TratamientoRecord,
  VacunaRecord,
  PesajeRecord,
  EvaluacionRecord,
  ComportamientoRecord,
  ProximaAccion,
} from "./clinicalTypes";

// Helper: fecha en ISO string relativa a un día base
function d(day: number, month: number, hour = 8, min = 0): string {
  return new Date(2026, month - 1, day, hour, min).toISOString();
}

// ── MB-001: "La Mocha" — Estrella, saludable, excelente GDP ────
const mb001Pesajes: PesajeRecord[] = [
  { id: "P-001", terneroId: "MB-001", fecha: d(2, 6), peso: 42, responsable: "Dr. Marcos Villalba" },
  { id: "P-002", terneroId: "MB-001", fecha: d(9, 6), peso: 47, responsable: "Dr. Marcos Villalba" },
  { id: "P-003", terneroId: "MB-001", fecha: d(16, 6), peso: 53, responsable: "Dr. Marcos Villalba" },
  { id: "P-004", terneroId: "MB-001", fecha: d(23, 6), peso: 58, responsable: "Dr. Marcos Villalba" },
  { id: "P-005", terneroId: "MB-001", fecha: d(30, 6), peso: 63, responsable: "Dr. Marcos Villalba" },
  { id: "P-006", terneroId: "MB-001", fecha: d(7, 7), peso: 68, responsable: "Dr. Marcos Villalba" },
];

const mb001Vacunas: VacunaRecord[] = [
  { id: "V-001", terneroId: "MB-001", nombre: "Clostridial", laboratorio: "Biogénesis", lote: "BIO-2215", fecha: d(15, 6), proximaDosis: d(27, 7), responsable: "Dr. Marcos Villalba" },
  { id: "V-002", terneroId: "MB-001", nombre: "Clostridial (2da dosis)", laboratorio: "Biogénesis", lote: "BIO-2215", fecha: d(6, 7), proximaDosis: d(27, 7), responsable: "Dr. Marcos Villalba" },
];

const mb001Evaluaciones: EvaluacionRecord[] = [
  { id: "E-001", terneroId: "MB-001", fecha: d(2, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.5, heces: "Normales", responsable: "Dr. Marcos Villalba" },
  { id: "E-002", terneroId: "MB-001", fecha: d(16, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.4, heces: "Normales", responsable: "Dr. Marcos Villalba" },
  { id: "E-003", terneroId: "MB-001", fecha: d(30, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.6, heces: "Normales", responsable: "Dr. Marcos Villalba" },
  { id: "E-004", terneroId: "MB-001", fecha: d(7, 7), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.3, heces: "Normales", responsable: "Dr. Marcos Villalba" },
];

const mb001Proximas: ProximaAccion[] = [
  { id: "PA-001", terneroId: "MB-001", tipo: "vacuna", titulo: "3ra dosis Clostridial", fecha: d(27, 7), completada: false },
  { id: "PA-002", terneroId: "MB-001", tipo: "pesaje", titulo: "Pesaje de rutina", fecha: d(14, 7), completada: false },
  { id: "PA-003", terneroId: "MB-001", tipo: "egreso", titulo: "Fecha estimada de egreso", fecha: d(15, 8), completada: false },
];

// ── MB-002: Tuvo neumonía, recuperado ───────────────────────────
const mb002Pesajes: PesajeRecord[] = [
  { id: "P-010", terneroId: "MB-002", fecha: d(29, 5), peso: 38, responsable: "Dr. Marcos Villalba" },
  { id: "P-011", terneroId: "MB-002", fecha: d(5, 6), peso: 43, responsable: "Dr. Marcos Villalba" },
  { id: "P-012", terneroId: "MB-002", fecha: d(12, 6), peso: 44, responsable: "Dr. Marcos Villalba" },
  { id: "P-013", terneroId: "MB-002", fecha: d(19, 6), peso: 48, responsable: "Dr. Marcos Villalba" },
  { id: "P-014", terneroId: "MB-002", fecha: d(26, 6), peso: 53, responsable: "Dr. Marcos Villalba" },
  { id: "P-015", terneroId: "MB-002", fecha: d(3, 7), peso: 57, responsable: "Dr. Marcos Villalba" },
  { id: "P-016", terneroId: "MB-002", fecha: d(7, 7), peso: 60, responsable: "Dr. Marcos Villalba" },
];

const mb002Tratamientos: TratamientoRecord[] = [
  { id: "T-001", terneroId: "MB-002", medicamento: "Enrofloxacina 10%", dosis: "5 ml", via: "IM", frecuencia: "c/24h", fechaInicio: d(10, 6), fechaFin: d(16, 6), motivo: "Neumonía — secreción nasal, tos, fiebre 39.8°C", responsable: "Dr. Marcos Villalba", resultado: "Curado", observaciones: "Buena respuesta al tratamiento. Alta a los 7 días." },
  { id: "T-002", terneroId: "MB-002", medicamento: "Ketoprofeno", dosis: "3 ml", via: "IM", frecuencia: "c/24h", fechaInicio: d(10, 6), fechaFin: d(12, 6), motivo: "Antiinflamatorio + antipirético acompañante", responsable: "Dr. Marcos Villalba", resultado: "Curado" },
];

const mb002Vacunas: VacunaRecord[] = [
  { id: "V-010", terneroId: "MB-002", nombre: "Clostridial", laboratorio: "Biogénesis", lote: "BIO-2214", fecha: d(20, 6), proximaDosis: d(11, 7), responsable: "Dr. Marcos Villalba", observaciones: "Aplicación retardada por enfermedad. Esperar recuperación completa." },
];

const mb002Evaluaciones: EvaluacionRecord[] = [
  { id: "E-010", terneroId: "MB-002", fecha: d(29, 5), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.4, heces: "Normales", responsable: "Dr. Marcos Villalba" },
  { id: "E-011", terneroId: "MB-002", fecha: d(10, 6), estadoGeneral: "Deprimido", colorMucosas: "Pálido", reflejoSuccion: "Débil", temperatura: 39.8, heces: "Normales", responsable: "Dr. Marcos Villalba", observaciones: "Inicio de sintomatología respiratoria. Se indica tratamiento." },
  { id: "E-012", terneroId: "MB-002", fecha: d(13, 6), estadoGeneral: "Deprimido", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.9, heces: "Normales", responsable: "Dr. Marcos Villalba", observaciones: "Evolución favorable. Descendió la fiebre." },
  { id: "E-013", terneroId: "MB-002", fecha: d(17, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.5, heces: "Normales", responsable: "Dr. Marcos Villalba", observaciones: "Completó tratamiento. Alta clínica." },
  { id: "E-014", terneroId: "MB-002", fecha: d(1, 7), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.4, heces: "Normales", responsable: "Dr. Marcos Villalba" },
];

const mb002Proximas: ProximaAccion[] = [
  { id: "PA-010", terneroId: "MB-002", tipo: "vacuna", titulo: "2da dosis Clostridial (pendiente)", fecha: d(11, 7), completada: false },
  { id: "PA-011", terneroId: "MB-002", tipo: "pesaje", titulo: "Pesaje de rutina", fecha: d(14, 7), completada: false },
  { id: "PA-012", terneroId: "MB-002", tipo: "egreso", titulo: "Fecha estimada de egreso", fecha: d(10, 8), completada: false },
];

const mb002Comportamientos: ComportamientoRecord[] = [
  { id: "C-001", terneroId: "MB-002", fecha: d(10, 6), apetito: "Disminuido", actitud: "Deprimido", heces: "Normales", observaciones: "Dejó de comer durante el pico de fiebre." },
  { id: "C-002", terneroId: "MB-002", fecha: d(17, 6), apetito: "Normal", actitud: "Alerta", heces: "Normales", observaciones: "Recuperó el apetito post-tratamiento." },
];

// ── MB-003: Diarrea leve, resuelto ──────────────────────────────
const mb003Pesajes: PesajeRecord[] = [
  { id: "P-020", terneroId: "MB-003", fecha: d(11, 6), peso: 41, responsable: "Dr. Marcos Villalba" },
  { id: "P-021", terneroId: "MB-003", fecha: d(18, 6), peso: 45, responsable: "Dr. Marcos Villalba" },
  { id: "P-022", terneroId: "MB-003", fecha: d(25, 6), peso: 49, responsable: "Dr. Marcos Villalba" },
  { id: "P-023", terneroId: "MB-003", fecha: d(2, 7), peso: 53, responsable: "Dr. Marcos Villalba" },
  { id: "P-024", terneroId: "MB-003", fecha: d(7, 7), peso: 55, responsable: "Dr. Marcos Villalba" },
];

const mb003Tratamientos: TratamientoRecord[] = [
  { id: "T-010", terneroId: "MB-003", medicamento: "Sulfadiazina + Trimetoprima", dosis: "10 ml", via: "Oral", frecuencia: "c/12h", fechaInicio: d(18, 6), fechaFin: d(20, 6), motivo: "Diarrea neonatal — heces líquidas sin sangre, buen estado general", responsable: "Dr. Marcos Villalba", resultado: "Curado" },
];

const mb003Vacunas: VacunaRecord[] = [
  { id: "V-020", terneroId: "MB-003", nombre: "Clostridial", laboratorio: "Biogénesis", lote: "BIO-2215", fecha: d(25, 6), proximaDosis: d(16, 7), responsable: "Dr. Marcos Villalba" },
];

const mb003Evaluaciones: EvaluacionRecord[] = [
  { id: "E-020", terneroId: "MB-003", fecha: d(11, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.5, heces: "Normales", responsable: "Dr. Marcos Villalba" },
  { id: "E-021", terneroId: "MB-003", fecha: d(18, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.6, heces: "Diarrea", responsable: "Dr. Marcos Villalba", observaciones: "Diarrea líquida. Iniciamos tratamiento oral." },
  { id: "E-022", terneroId: "MB-003", fecha: d(21, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.4, heces: "Normales", responsable: "Dr. Marcos Villalba", observaciones: "Diarrea resuelta. Sin complicaciones." },
  { id: "E-023", terneroId: "MB-003", fecha: d(3, 7), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.5, heces: "Normales", responsable: "Dr. Marcos Villalba" },
];

const mb003Proximas: ProximaAccion[] = [
  { id: "PA-020", terneroId: "MB-003", tipo: "vacuna", titulo: "2da dosis Clostridial", fecha: d(16, 7), completada: false },
  { id: "PA-021", terneroId: "MB-003", tipo: "pesaje", titulo: "Pesaje de rutina", fecha: d(14, 7), completada: false },
  { id: "PA-022", terneroId: "MB-003", tipo: "egreso", titulo: "Fecha estimada de egreso", fecha: d(1, 8), completada: false },
];

// ── MB-004: Saludable, rutina ───────────────────────────────────
const mb004Pesajes: PesajeRecord[] = [
  { id: "P-030", terneroId: "MB-004", fecha: d(16, 6), peso: 36, responsable: "Dr. Marcos Villalba" },
  { id: "P-031", terneroId: "MB-004", fecha: d(23, 6), peso: 41, responsable: "Dr. Marcos Villalba" },
  { id: "P-032", terneroId: "MB-004", fecha: d(30, 6), peso: 46, responsable: "Dr. Marcos Villalba" },
  { id: "P-033", terneroId: "MB-004", fecha: d(7, 7), peso: 50, responsable: "Dr. Marcos Villalba" },
];

const mb004Vacunas: VacunaRecord[] = [
  { id: "V-030", terneroId: "MB-004", nombre: "Clostridial", laboratorio: "Biogénesis", lote: "BIO-2216", fecha: d(30, 6), proximaDosis: d(21, 7), responsable: "Dr. Marcos Villalba" },
];

const mb004Evaluaciones: EvaluacionRecord[] = [
  { id: "E-030", terneroId: "MB-004", fecha: d(16, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.4, heces: "Normales", responsable: "Dr. Marcos Villalba" },
  { id: "E-031", terneroId: "MB-004", fecha: d(1, 7), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.5, heces: "Normales", responsable: "Dr. Marcos Villalba" },
];

const mb004Proximas: ProximaAccion[] = [
  { id: "PA-030", terneroId: "MB-004", tipo: "vacuna", titulo: "2da dosis Clostridial", fecha: d(21, 7), completada: false },
  { id: "PA-031", terneroId: "MB-004", tipo: "pesaje", titulo: "Pesaje de rutina", fecha: d(14, 7), completada: false },
  { id: "PA-032", terneroId: "MB-004", tipo: "egreso", titulo: "Fecha estimada de egreso", fecha: d(5, 8), completada: false },
];

// ── MB-005: Problema respiratorio activo ────────────────────────
const mb005Pesajes: PesajeRecord[] = [
  { id: "P-040", terneroId: "MB-005", fecha: d(21, 6), peso: 35, responsable: "Dr. Marcos Villalba" },
  { id: "P-041", terneroId: "MB-005", fecha: d(28, 6), peso: 39, responsable: "Dr. Marcos Villalba" },
  { id: "P-042", terneroId: "MB-005", fecha: d(5, 7), peso: 41, responsable: "Dr. Marcos Villalba" },
];

const mb005Tratamientos: TratamientoRecord[] = [
  { id: "T-020", terneroId: "MB-005", medicamento: "Enrofloxacina 10%", dosis: "4 ml", via: "IM", frecuencia: "c/24h", fechaInicio: d(3, 7), motivo: "Síntomas respiratorios — tos, secreción nasal, fiebre 39.5°C", responsable: "Dr. Marcos Villalba", resultado: "Mejorando", observaciones: "Tratamiento en curso. Evolución favorable." },
  { id: "T-021", terneroId: "MB-005", medicamento: "Flunixin Meglumine", dosis: "2.5 ml", via: "IM", frecuencia: "c/24h", fechaInicio: d(3, 7), fechaFin: d(5, 7), motivo: "Antiinflamatorio acompañante", responsable: "Dr. Marcos Villalba", resultado: "Mejorando" },
];

const mb005Evaluaciones: EvaluacionRecord[] = [
  { id: "E-040", terneroId: "MB-005", fecha: d(21, 6), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.5, heces: "Normales", responsable: "Dr. Marcos Villalba" },
  { id: "E-041", terneroId: "MB-005", fecha: d(3, 7), estadoGeneral: "Deprimido", colorMucosas: "Pálido", reflejoSuccion: "Débil", temperatura: 39.5, heces: "Normales", responsable: "Dr. Marcos Villalba", observaciones: "Cuadro respiratorio agudo. Se indica antibioticoterapia." },
  { id: "E-042", terneroId: "MB-005", fecha: d(5, 7), estadoGeneral: "Deprimido", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.8, heces: "Normales", responsable: "Dr. Marcos Villalba", observaciones: "Leve mejoría. Continuar tratamiento." },
  { id: "E-043", terneroId: "MB-005", fecha: d(7, 7), estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal", temperatura: 38.4, heces: "Normales", responsable: "Dr. Marcos Villalba", observaciones: "Mejoría significativa. Completar esquema antibiótico." },
];

const mb005Proximas: ProximaAccion[] = [
  { id: "PA-040", terneroId: "MB-005", tipo: "tratamiento", titulo: "Continuar Enrofloxacina (restan 3 dosis)", fecha: d(10, 7), completada: false },
  { id: "PA-041", terneroId: "MB-005", tipo: "pesaje", titulo: "Pesaje de control (baja GDP)", fecha: d(12, 7), completada: false },
  { id: "PA-042", terneroId: "MB-005", tipo: "vacuna", titulo: "1ra dosis Clostridial (pendiente — postergar hasta alta)", fecha: d(14, 7), completada: false },
];

// ── Consolidated Mock Data ──────────────────────────────────────

export const MOCK_CLINICAL_DATA: ClinicalAnimalData[] = [
  {
    terneroId: "MB-001",
    tratamientos: [],
    vacunas: mb001Vacunas,
    pesajes: mb001Pesajes,
    evaluaciones: mb001Evaluaciones,
    comportamientos: [],
    proximasAcciones: mb001Proximas,
  },
  {
    terneroId: "MB-002",
    tratamientos: mb002Tratamientos,
    vacunas: mb002Vacunas,
    pesajes: mb002Pesajes,
    evaluaciones: mb002Evaluaciones,
    comportamientos: mb002Comportamientos,
    proximasAcciones: mb002Proximas,
  },
  {
    terneroId: "MB-003",
    tratamientos: mb003Tratamientos,
    vacunas: mb003Vacunas,
    pesajes: mb003Pesajes,
    evaluaciones: mb003Evaluaciones,
    comportamientos: [],
    proximasAcciones: mb003Proximas,
  },
  {
    terneroId: "MB-004",
    tratamientos: [],
    vacunas: mb004Vacunas,
    pesajes: mb004Pesajes,
    evaluaciones: mb004Evaluaciones,
    comportamientos: [],
    proximasAcciones: mb004Proximas,
  },
  {
    terneroId: "MB-005",
    tratamientos: mb005Tratamientos,
    vacunas: [],
    pesajes: mb005Pesajes,
    evaluaciones: mb005Evaluaciones,
    comportamientos: [],
    proximasAcciones: mb005Proximas,
  },
];

// ── Terneros para la demo (compatibles con App.tsx) ─────────────
// Estos terneros se renderizan en la lista del Historial Clínico.

import type { Ternero } from "../../types";

export const CLINICAL_TERNEROS: Ternero[] = [
  {
    id: "MB-001", botonIdentificatorio: "12345-0987654329", caravana: "9876", fechaNacimiento: d(1, 6), horaParto: "08:00", tipoParto: "A1", vacaMadre: "VCA-401", peso: 42, sexo: "H",
    estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal",
    dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false,
    calostrado: true, calidadCalostro: "Buena", horaCalostrado: "09:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "",
    estadoPreparto: "INGRESADO", fechaIngresoGuachera: d(2, 6),
    creadoPor: "veterinario@campo.com", fechaCreacion: d(1, 6, 10, 0),
  },
  {
    id: "MB-002", botonIdentificatorio: "12345-0987654330", caravana: "1234567899", fechaNacimiento: d(28, 5), horaParto: "10:00", tipoParto: "A1", vacaMadre: "VCA-089", peso: 38, sexo: "M",
    estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal",
    dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false,
    calostrado: true, calidadCalostro: "Buena", horaCalostrado: "11:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "",
    estadoPreparto: "INGRESADO", fechaIngresoGuachera: d(29, 5),
    creadoPor: "veterinario@campo.com", fechaCreacion: d(28, 5, 10, 0),
  },
  {
    id: "MB-003", botonIdentificatorio: "12345-0987654331", caravana: "1234567800", fechaNacimiento: d(10, 6), horaParto: "09:00", tipoParto: "A1", vacaMadre: "VCA-223", peso: 41, sexo: "M",
    estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal",
    dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false,
    calostrado: true, calidadCalostro: "Buena", horaCalostrado: "10:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "",
    estadoPreparto: "INGRESADO", fechaIngresoGuachera: d(11, 6),
    creadoPor: "veterinario@campo.com", fechaCreacion: d(10, 6, 10, 0),
  },
  {
    id: "MB-004", botonIdentificatorio: "12345-0987654332", caravana: "5432", fechaNacimiento: d(15, 6), horaParto: "07:30", tipoParto: "A1", vacaMadre: "VCA-312", peso: 36, sexo: "H",
    estadoGeneral: "Estable", colorMucosas: "Rosado", reflejoSuccion: "Normal",
    dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false,
    calostrado: true, calidadCalostro: "Buena", horaCalostrado: "08:30", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "",
    estadoPreparto: "INGRESADO", fechaIngresoGuachera: d(16, 6),
    creadoPor: "veterinario@campo.com", fechaCreacion: d(15, 6, 10, 0),
  },
  {
    id: "MB-005", botonIdentificatorio: "12345-0987654333", caravana: "1234567802", fechaNacimiento: d(20, 6), horaParto: "14:00", tipoParto: "A1", vacaMadre: "VCA-078", peso: 35, sexo: "M",
    estadoGeneral: "Deprimido", colorMucosas: "Rosado", reflejoSuccion: "Normal",
    dificultadRespiratoria: false, debilidad: false, malformaciones: false, partoDistocico: false,
    calostrado: true, calidadCalostro: "Regular", horaCalostrado: "15:00", tratamientosPreparto: [], seParaNormal: true, dificultadesPararse: "",
    estadoPreparto: "INGRESADO", fechaIngresoGuachera: d(21, 6),
    creadoPor: "veterinario@campo.com", fechaCreacion: d(20, 6, 10, 0),
  },
];
