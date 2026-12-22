import type { CalfRequest, CalfResponse, CalfUpdateRequest } from "../../../api/calves.ts";

// Form values <-> API bodies of the partero calf form (register and, in
// feature 025, edit). Pure, so it is tested with node --test.

type Sexo = "M" | "H";
type EstadoGeneral = "ESTABLE" | "DEPRIMIDO" | "CRITICO";
type ColorMucosas = "ROSADO" | "PALIDO" | "CIANOTICO" | "ICTERICO";
type ReflejoSuccion = "NORMAL" | "DEBIL" | "AUSENTE";
type BirthType = CalfRequest["birthType"];

export type PrePartoFormData = Omit<CalfRequest, "createdBy">;


export interface FormValues {
  fechaNacimiento: string;
  horaParto: string;
  birthType: BirthType;
  motherCow: string;
  sex: Sexo;
  senasaId: string;
  caravana: string;
  weightKg: string;
  calostrado: "si" | "no";
  colostrumBrix: string;
  colostrumDonorCow: string;
  horaCalostrado: string;
  niketamida: boolean;
  niketamidaHora: string;
  niketamidaDosis: string;
  dexa: boolean;
  dexaHora: string;
  dexaDosis: string;
  metacam: boolean;
  metacamHora: string;
  metacamDosis: string;
  bisolvon: boolean;
  bisolvonHora: string;
  bisolvonDosis: string;
  atb: boolean;
  atbHora: string;
  atbDosis: string;
  estadoGeneral: EstadoGeneral;
  colorMucosas: ColorMucosas;
  reflejoSuccion: ReflejoSuccion;
  stands: boolean;
  breathingDifficulty: boolean;
  weakness: boolean;
  malformations: boolean;
  dystocicBirth: boolean;
}

function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

export function buildRequest(values: FormValues): PrePartoFormData {
  const treatments: CalfRequest["treatments"] = [];
  if (values.niketamida)
    treatments.push({
      drug: "NIKETAMIDA",
      dose: values.niketamidaDosis.trim(),
      appliedAt: normalizeTime(values.niketamidaHora),
    });
  if (values.dexa)
    treatments.push({
      drug: "DEXA",
      dose: values.dexaDosis.trim(),
      appliedAt: normalizeTime(values.dexaHora),
    });
  if (values.metacam)
    treatments.push({
      drug: "METACAM",
      dose: values.metacamDosis.trim(),
      appliedAt: normalizeTime(values.metacamHora),
    });
  if (values.bisolvon)
    treatments.push({
      drug: "BISOLVON",
      dose: values.bisolvonDosis.trim(),
      appliedAt: normalizeTime(values.bisolvonHora),
    });
  if (values.atb)
    treatments.push({
      drug: "ATB",
      dose: values.atbDosis.trim(),
      appliedAt: normalizeTime(values.atbHora),
    });

  const weight = values.weightKg.trim();
  const payload: PrePartoFormData = {
    senasaId: values.senasaId.trim().toUpperCase(),
    birthDateTime: `${values.fechaNacimiento}T${values.horaParto}:00`,
    birthType: values.birthType,
    sex: values.sex,
    motherCow: values.motherCow.trim().toUpperCase(),
    colostrumGiven: values.calostrado === "si",
    generalState: values.estadoGeneral,
    mucousColor: values.colorMucosas,
    suctionReflex: values.reflejoSuccion,
    stands: values.stands,
    breathingDifficulty: values.breathingDifficulty,
    weakness: values.weakness,
    malformations: values.malformations,
    dystocicBirth: values.dystocicBirth,
    treatments,
  };

  const caravana = values.caravana.trim();
  if (caravana) payload.caravana = caravana;
  if (weight) payload.weightKg = Number(weight);
  if (values.calostrado === "si") {
    payload.colostrumTime = normalizeTime(values.horaCalostrado);
    payload.colostrumBrix = Number(values.colostrumBrix);
    const donor = values.colostrumDonorCow.trim().toUpperCase();
    if (donor) payload.colostrumDonorCow = donor;
  }

  return payload;
}

type Drug = CalfRequest["treatments"][number]["drug"];

/** The five toggles of "Tratamientos pre-parto" and their form fields. */
export const TREATMENT_FIELDS = [
  { drug: "NIKETAMIDA", key: "niketamida", hora: "niketamidaHora", dosis: "niketamidaDosis" },
  { drug: "DEXA", key: "dexa", hora: "dexaHora", dosis: "dexaDosis" },
  { drug: "METACAM", key: "metacam", hora: "metacamHora", dosis: "metacamDosis" },
  { drug: "BISOLVON", key: "bisolvon", hora: "bisolvonHora", dosis: "bisolvonDosis" },
  { drug: "ATB", key: "atb", hora: "atbHora", dosis: "atbDosis" },
] as const satisfies readonly { drug: Drug; key: keyof FormValues; hora: keyof FormValues; dosis: keyof FormValues }[];

export const EMPTY_FORM: FormValues = {
  fechaNacimiento: "",
  horaParto: "",
  birthType: "A0",
  motherCow: "",
  sex: "M",
  senasaId: "",
  caravana: "",
  weightKg: "",
  calostrado: "no",
  colostrumBrix: "",
  colostrumDonorCow: "",
  horaCalostrado: "",
  niketamida: false,
  niketamidaHora: "",
  niketamidaDosis: "",
  dexa: false,
  dexaHora: "",
  dexaDosis: "",
  metacam: false,
  metacamHora: "",
  metacamDosis: "",
  bisolvon: false,
  bisolvonHora: "",
  bisolvonDosis: "",
  atb: false,
  atbHora: "",
  atbDosis: "",
  estadoGeneral: "ESTABLE",
  colorMucosas: "ROSADO",
  reflejoSuccion: "NORMAL",
  stands: true,
  breathingDifficulty: false,
  weakness: false,
  malformations: false,
  dystocicBirth: false,
};

function hhmm(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : "";
}

/** The form filled with a recorded calf, for the partero's edit. */
export function valuesFromCalf(calf: CalfResponse): FormValues {
  const [date = "", time = ""] = (calf.birthDateTime ?? "").split("T");
  const values: FormValues = {
    ...EMPTY_FORM,
    fechaNacimiento: date,
    horaParto: hhmm(time),
    birthType: calf.birthType as BirthType,
    motherCow: calf.motherCow ?? "",
    sex: calf.sex as Sexo,
    senasaId: calf.senasaId ?? "",
    caravana: calf.caravana ?? "",
    weightKg: calf.weightKg == null ? "" : String(calf.weightKg),
    calostrado: calf.colostrumGiven ? "si" : "no",
    colostrumBrix: calf.colostrumBrix == null ? "" : String(calf.colostrumBrix),
    colostrumDonorCow: calf.colostrumDonorCow ?? "",
    horaCalostrado: hhmm(calf.colostrumTime),
    estadoGeneral: calf.generalState as EstadoGeneral,
    colorMucosas: calf.mucousColor as ColorMucosas,
    reflejoSuccion: calf.suctionReflex as ReflejoSuccion,
    stands: calf.stands,
    breathingDifficulty: calf.breathingDifficulty,
    weakness: calf.weakness,
    malformations: calf.malformations,
    dystocicBirth: calf.dystocicBirth,
  };
  for (const treatment of calf.treatments ?? []) {
    const field = TREATMENT_FIELDS.find((f) => f.drug === treatment.drug);
    if (!field) continue;
    values[field.key] = true;
    values[field.dosis] = treatment.dose;
    values[field.hora] = hhmm(treatment.appliedAt);
  }
  return values;
}

/** Drugs already given: clinical history the edit shows but cannot change (RNF-02). */
export function recordedDrugs(calf: Pick<CalfResponse, "treatments">): ReadonlySet<Drug> {
  return new Set((calf.treatments ?? []).map((t) => t.drug));
}

/**
 * Body of the edit: the whole record, and only the treatments checked in this
 * edit. The form has no notes field, so the recorded notes are sent back as
 * they are instead of being erased.
 */
export function toUpdateRequest(
  values: FormValues,
  calf: Pick<CalfResponse, "treatments" | "notes">,
  performedBy: string,
): CalfUpdateRequest {
  const recorded = recordedDrugs(calf);
  const { treatments, ...record } = buildRequest(values);
  return {
    ...record,
    ...(calf.notes ? { notes: calf.notes } : {}),
    newTreatments: treatments.filter((t) => !recorded.has(t.drug)),
    performedBy,
  };
}
