import type { CalfResponse, CalfSummary } from "./calves";
import type {
  ColorMucosas,
  EstadoGeneral,
  EstadoPreparto,
  ReflejoSuccion,
  Ternero,
} from "../types/ternero";

/**
 * Canonical -> prototype adapter (feature 004, D-005).
 *
 * The Guachera panel is still typed with the prototype `Ternero`. This is the
 * single place that knows both models. It accepts a list summary (Pre-parto
 * refresh) or the full response (detail / admission) and completes the mapping
 * so a `EN_GUACHERA` calf shows up as `INGRESADO` with its identifier, mother,
 * admission weight, admission date and a default `RECIBIDOR` stage.
 */
function isCalfResponse(calf: CalfSummary | CalfResponse): calf is CalfResponse {
  return "generalState" in calf;
}

const GENERAL_STATE: Record<string, EstadoGeneral> = {
  ESTABLE: "Estable",
  DEPRIMIDO: "Deprimido",
  CRITICO: "Crítico",
};

const MUCOUS: Record<string, ColorMucosas> = {
  ROSADO: "Rosado",
  PALIDO: "Pálido",
  CIANOTICO: "Cianótico",
  ICTERICO: "Ictérico",
};

const REFLEX: Record<string, ReflejoSuccion> = {
  NORMAL: "Normal",
  DEBIL: "Débil",
  AUSENTE: "Ausente",
};

export function toTernero(calf: CalfSummary | CalfResponse): Ternero {
  const detail = isCalfResponse(calf) ? calf : null;
  const enGuachera = calf.status === "EN_GUACHERA";
  // Recría statuses belong to the recría module (E5); for the Guachera/Preparto
  // model a calf that already left guachera counts as EGRESADO.
  const egresado =
    calf.status === "EGRESADO_TRANSICION" ||
    calf.status === "EN_RECRIA" ||
    calf.status === "EGRESADO_RECRIA";
  const estadoPreparto: EstadoPreparto = egresado
    ? "EGRESADO"
    : enGuachera
      ? "INGRESADO"
      : calf.readyByPartero
        ? "LISTO"
        : "EN_PREPARTO";

  return {
    id: calf.id,
    senasaId: calf.senasaId,
    botonIdentificatorio: calf.senasaId,
    caravana: calf.caravana ?? "",
    fechaNacimiento: calf.birthDateTime,
    horaParto: calf.birthDateTime.slice(11, 16),
    tipoParto: detail?.birthType ?? "",
    vacaMadre: detail?.motherCow ?? "",
    peso: detail?.admissionWeightKg ?? calf.weightKg ?? 0,
    sexo: calf.sex === "H" ? "H" : "M",
    estadoGeneral: (detail && GENERAL_STATE[detail.generalState]) ?? "Estable",
    colorMucosas: (detail && MUCOUS[detail.mucousColor]) ?? "Rosado",
    reflejoSuccion: (detail && REFLEX[detail.suctionReflex]) ?? "Normal",
    dificultadRespiratoria: detail?.breathingDifficulty ?? false,
    debilidad: detail?.weakness ?? false,
    malformaciones: detail?.malformations ?? false,
    partoDistocico: detail?.dystocicBirth ?? false,
    calostrado: detail?.colostrumGiven ?? calf.colostrumGiven ?? false,
    calidadCalostro: "",
    brixCalostro: detail?.colostrumBrix ?? calf.colostrumBrix ?? null,
    horaCalostrado: detail?.colostrumTime ?? "",
    tratamientosPreparto: [],
    seParaNormal: detail?.stands ?? true,
    dificultadesPararse: "",
    estadoPreparto,
    readyByPartero: calf.readyByPartero ?? false,
    // Conserva la fecha de ingreso aunque el ternero haya muerto después,
    // para poder distinguir si murió en Pre-parto o en Guachera.
    fechaIngresoGuachera: calf.admittedAt ?? undefined,
    fechaEgreso: egresado ? (detail?.exitedAt ?? calf.exitedAt) ?? undefined : undefined,
    etapaActual: enGuachera ? (calf.sex === "H" ? "JAULAS" : "RECIBIDOR") : undefined,
    creadoPor: "",
    fechaCreacion: detail?.createdAt ?? calf.birthDateTime,
    fechaMuerte: detail?.deathAt ?? undefined,
    causaMuerte: detail?.deathCategory ?? undefined,
    detalleMuerte: detail?.deathDetail ?? undefined,
  };
}
