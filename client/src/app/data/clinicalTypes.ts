// ── Clinical History Types ──────────────────────────────────────

export type ViaMedicamento = "IM" | "IV" | "SC" | "Oral" | "Tópico";
export type ResultadoTratamiento = "Curado" | "Mejorando" | "Sin cambios" | "Empeoró";
export type TipoHeces = "Normales" | "Diarrea" | "Estreñidas";
export type NivelApetito = "Normal" | "Disminuido" | "Anorexia";
export type ActitudAnimal = "Alerta" | "Deprimido" | "Decaído";
export type EventoTipo = "ingreso" | "tratamiento" | "vacuna" | "pesaje" | "evaluacion" | "comportamiento";

// ── Clinical Records ────────────────────────────────────────────

export interface TratamientoRecord {
  id: string;
  terneroId: string;
  medicamento: string;
  dosis: string;
  via: ViaMedicamento;
  frecuencia: string;
  fechaInicio: string;
  fechaFin?: string;
  motivo: string;
  responsable: string;
  resultado?: ResultadoTratamiento;
  observaciones?: string;
}

export interface VacunaRecord {
  id: string;
  terneroId: string;
  nombre: string;
  laboratorio?: string;
  lote?: string;
  fecha: string;
  proximaDosis?: string;
  responsable: string;
  observaciones?: string;
}

export interface PesajeRecord {
  id: string;
  terneroId: string;
  fecha: string;
  peso: number;
  responsable?: string;
}

export interface EvaluacionRecord {
  id: string;
  terneroId: string;
  fecha: string;
  estadoGeneral: "Estable" | "Deprimido" | "Crítico";
  colorMucosas: "Rosado" | "Pálido" | "Cianótico" | "Ictérico";
  reflejoSuccion: "Normal" | "Débil" | "Ausente";
  temperatura?: number;
  heces?: TipoHeces;
  responsable?: string;
  observaciones?: string;
}

export interface ComportamientoRecord {
  id: string;
  terneroId: string;
  fecha: string;
  apetito: NivelApetito;
  actitud: ActitudAnimal;
  heces: TipoHeces;
  observaciones?: string;
}

// ── Timeline Event ──────────────────────────────────────────────

export interface EventoClinico {
  id: string;
  terneroId: string;
  tipo: EventoTipo;
  fecha: string;
  titulo: string;
  descripcion: string;
}

// ── Próximas Acciones ───────────────────────────────────────────

export interface ProximaAccion {
  id: string;
  terneroId: string;
  tipo: "vacuna" | "pesaje" | "egreso" | "tratamiento";
  titulo: string;
  fecha: string;
  completada: boolean;
}

// ── Container for all clinical data for one animal ──────────────

export interface ClinicalAnimalData {
  terneroId: string;
  tratamientos: TratamientoRecord[];
  vacunas: VacunaRecord[];
  pesajes: PesajeRecord[];
  evaluaciones: EvaluacionRecord[];
  comportamientos: ComportamientoRecord[];
  proximasAcciones: ProximaAccion[];
}

// ── Form types for mini-forms ───────────────────────────────────

export interface TratamientoFormData {
  medicamento: string;
  dosis: string;
  via: ViaMedicamento;
  frecuencia: string;
  fechaInicio: string;
  fechaFin: string;
  motivo: string;
  observaciones: string;
}

export interface VacunaFormData {
  nombre: string;
  laboratorio: string;
  lote: string;
  fecha: string;
  proximaDosis: string;
  observaciones: string;
}

export interface PesajeFormData {
  peso: string;
  fecha: string;
}

export interface EvaluacionFormData {
  estadoGeneral: "Estable" | "Deprimido" | "Crítico";
  colorMucosas: "Rosado" | "Pálido" | "Cianótico" | "Ictérico";
  reflejoSuccion: "Normal" | "Débil" | "Ausente";
  temperatura: string;
  heces: TipoHeces;
  observaciones: string;
}

export interface ComportamientoFormData {
  apetito: NivelApetito;
  actitud: ActitudAnimal;
  heces: TipoHeces;
  observaciones: string;
}

// ── Pre-Parto Types ─────────────────────────────────────────────

export interface PrePartoMedicacion {
  medicamento: string;   // "NIKETAMIDA" | "DEXA" | "METACAM" | "BISOLVON" | "ATB"
  horaAplicacion: string; // HH:MM format
}
