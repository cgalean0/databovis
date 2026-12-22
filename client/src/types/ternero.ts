import type { PrePartoMedicacion } from "../app/data/clinicalTypes";

export type Rol =
  | "PARTERO"
  | "PEON_GUACHERA"
  | "OPERARIO_RECRIA"
  | "VETERINARIO"
  | "ADMIN"
  | "ENCARGADO_FARMACIA";

/** Areas of the establishment (spec 020). Mirrors the backend `Area` enum. */
export type AreaCode = "PREPARTO" | "GUACHERA" | "RECRIA" | "FARMACIA" | "ADMINISTRACION";
export type Sexo = "M" | "H";
export type EstadoGeneral = "Estable" | "Deprimido" | "Crítico";
export type ColorMucosas = "Rosado" | "Pálido" | "Cianótico" | "Ictérico";
export type ReflejoSuccion = "Normal" | "Débil" | "Ausente";
export type EstadoPreparto = "EN_PREPARTO" | "EN_REVISION" | "LISTO" | "NO_LISTO" | "INGRESADO" | "EGRESADO";
export type EtapaGuacheraHembra = "RECIBIDOR" | "JAULAS" | "TRANSICION" | "DESLECHADA";
export type EtapaGuacheraMacho = "RECIBIDOR" | "CORRAL" | "DESLECHADO";
export type EtapaGuachera = EtapaGuacheraHembra | EtapaGuacheraMacho;

/**
 * Categoría estructurada de causa de muerte (feature 007, D-003).
 * Refleja exactamente el enum `DeathCategory` del backend.
 */
export type CausaMuerte =
  | "MUERTE_NATURAL"
  | "DIARREA"
  | "NEUMONIA_RESPIRATORIA"
  | "DEBILIDAD_AL_NACER"
  | "ACCIDENTE_LESION"
  | "OTRA";

export const CAUSAS_MUERTE: ReadonlyArray<{
  valor: CausaMuerte;
  etiqueta: string;
}> = [
  { valor: "MUERTE_NATURAL", etiqueta: "Muerte natural" },
  { valor: "DIARREA", etiqueta: "Diarrea" },
  { valor: "NEUMONIA_RESPIRATORIA", etiqueta: "Neumonía / respiratoria" },
  { valor: "DEBILIDAD_AL_NACER", etiqueta: "Debilidad al nacer" },
  { valor: "ACCIDENTE_LESION", etiqueta: "Accidente / lesión" },
  { valor: "OTRA", etiqueta: "Otra" },
];

export interface CambioEtapa {
  fecha: string;
  usuario: string;
  desde: EtapaGuachera | null;
  hasta: EtapaGuachera;
}

/** A staff member and their assigned areas (spec 020). No credentials: login is 007. */
export interface Usuario {
  email: string;
  nombre: string;
  rol: Rol;
  areas: AreaCode[];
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
  /** Brix del calostro registrado al nacer (feature 027). */
  brixCalostro?: number | null;
  horaCalostrado: string;
  tratamientosPreparto: PrePartoMedicacion[];
  seParaNormal: boolean;
  dificultadesPararse: string;
  estadoPreparto: EstadoPreparto;
  readyByPartero?: boolean;
  fechaIngresoGuachera?: string;
  /** Último ingreso a Recría (evento `RECRIA_ADMITTED`), si pasó por Recría. */
  fechaIngresoRecria?: string;
  fechaEgreso?: string;
  etapaActual?: EtapaGuachera;
  historialEtapas?: CambioEtapa[];
  creadoPor: string;
  fechaCreacion: string;
  /** Instante de muerte (`CalfResponse.deathAt`) si el ternero murió. */
  fechaMuerte?: string;
  /** Categoría estructurada (`CalfResponse.deathCategory`). */
  causaMuerte?: CausaMuerte;
  /** Texto explicativo opcional (obligatorio cuando `causaMuerte === "OTRA"`). */
  detalleMuerte?: string;
}

export type View =
  | "partero-dashboard"
  | "partero-form"
  | "vet-dashboard"
  | "vet-detail"
  | "admin-dashboard"
  | "admin-report"
  | "farmacia-dashboard"
  | "recria-operario"
  | "guachera-peon"
  | "area-pendiente";
