import type { PrePartoMedicacion } from "../app/data/clinicalTypes";

export type Rol = "PARTERO" | "VETERINARIO" | "ADMIN";
export type Sexo = "M" | "H";
export type EstadoGeneral = "Estable" | "Deprimido" | "Crítico";
export type ColorMucosas = "Rosado" | "Pálido" | "Cianótico" | "Ictérico";
export type ReflejoSuccion = "Normal" | "Débil" | "Ausente";
export type EstadoPreparto = "EN_PREPARTO" | "EN_REVISION" | "LISTO" | "NO_LISTO" | "INGRESADO" | "EGRESADO";
export type EtapaGuacheraHembra = "RECIBIDOR" | "JAULAS" | "TRANSICION" | "DESLECHADA";
export type EtapaGuacheraMacho = "RECIBIDOR" | "CORRAL" | "DESLECHADO";
export type EtapaGuachera = EtapaGuacheraHembra | EtapaGuacheraMacho;

export interface CambioEtapa {
  fecha: string;
  usuario: string;
  desde: EtapaGuachera | null;
  hasta: EtapaGuachera;
}

export interface Usuario {
  email: string;
  nombre: string;
  rol: Rol;
  password: string;
}

export interface Ternero {
  id: string;
  senasaId?: string;
  botonIdentificatorio: string;
  caravana: string;
  fechaNacimiento: string;
  horaParto: string;
  tipoParto: string;
  vacaMadre: string;
  peso: number;
  sexo: Sexo;
  estadoGeneral: EstadoGeneral;
  colorMucosas: ColorMucosas;
  reflejoSuccion: ReflejoSuccion;
  dificultadRespiratoria: boolean;
  debilidad: boolean;
  malformaciones: boolean;
  partoDistocico: boolean;
  calostrado: boolean;
  calidadCalostro: string;
  horaCalostrado: string;
  tratamientosPreparto: PrePartoMedicacion[];
  seParaNormal: boolean;
  dificultadesPararse: string;
  estadoPreparto: EstadoPreparto;
  readyByPartero?: boolean;
  fechaIngresoGuachera?: string;
  fechaEgreso?: string;
  etapaActual?: EtapaGuachera;
  historialEtapas?: CambioEtapa[];
  creadoPor: string;
  fechaCreacion: string;
}

export type View =
  | "partero-dashboard"
  | "partero-form"
  | "vet-dashboard"
  | "vet-detail"
  | "admin-dashboard"
  | "admin-report";
