import type { CalfResponse, CalfStatus, CalfSummary } from "../../../../api/calves.ts";
import type { TreatmentJson } from "../../../../api/treatments.ts";
import type { Sexo } from "../../../../types/ternero.ts";
import type { Diet, DietChange, Pen, PenMove, Weighing } from "../../../recria/index.ts";
import { normalizeName } from "../../costos/domain/rules.ts";
import type { AnimalCostInput, DoseInput } from "../domain/animalCost.ts";
import type { DietChangeInput } from "../domain/feeding.ts";
import { toMs } from "../domain/timeline.ts";

// Reads what the cost of each animal needs from the existing API (spec 026,
// T11): the calf with its events and birth treatments, the clinical doses
// given, and in Recría its pen moves, weighings and the diet of each pen.

/** The API calls, injected so the loader is tested without a server. */
export interface CostSources {
  listCalves(): Promise<CalfSummary[]>;
  getCalf(id: string): Promise<CalfResponse>;
  listTreatments(calfId: string): Promise<TreatmentJson[]>;
  listPenMoves(calfId: string): Promise<PenMove[]>;
  listWeighings(calfId: string): Promise<Weighing[]>;
  listPens(): Promise<Pen[]>;
  listDietChanges(penId: string): Promise<DietChange[]>;
  listDiets(): Promise<Diet[]>;
}

export interface AnimalRecord {
  id: string;
  caravana: string | null;
  senasaId: string;
  status: CalfStatus;
  /** When it left Guachera; null if it has not (D-12). */
  guacheraExitedAt: string | null;
  input: AnimalCostInput;
}

interface CalfEventJson {
  type: string;
  at: string;
}

const BATCH = 8;
const REACHED_RECRIA: readonly CalfStatus[] = ["EN_RECRIA", "EGRESADO_RECRIA"];

const lastEvent = (calf: CalfResponse, type: string): string | null =>
  ((calf as CalfResponse & { events?: CalfEventJson[] }).events ?? []).filter((e) => e.type === type).at(-1)?.at ?? null;

export interface CalfExtras {
  treatments: readonly TreatmentJson[];
  moves: readonly PenMove[];
  weighings: readonly Weighing[];
  changesByPen: Readonly<Record<number, readonly DietChangeInput[]>>;
}

export function toCostInput(calf: CalfResponse, extras: CalfExtras): AnimalCostInput {
  const recriaAdmittedAt = lastEvent(calf, "RECRIA_ADMITTED");
  const weights = [
    ...(calf.admittedAt && calf.admissionWeightKg ? [{ ms: toMs(calf.admittedAt), kg: calf.admissionWeightKg }] : []),
    ...extras.weighings.map((w) => ({ ms: toMs(`${w.weighedOn}T00:00:00`), kg: w.weightKg })),
  ].sort((a, b) => a.ms - b.ms);
  // 025, D-11: the last weight known before the dose; none uses the reference weight of its age.
  const weightAt = (at: string) => weights.filter((w) => w.ms <= toMs(at)).at(-1)?.kg ?? null;
  const dose = (at: string, drug: string, text: string): DoseInput => ({ at, drug, dose: text, weightKg: weightAt(at) });

  const birthDay = calf.birthDateTime.slice(0, 10);
  const doses = [
    ...(calf.birthTreatments ?? []).map((t) => dose(`${birthDay}T${t.time}`, t.drug, t.dose)),
    ...extras.treatments.flatMap((t) =>
      t.drugs.flatMap((d) => d.doses.filter((x) => x.givenAt).map((x) => dose(x.givenAt as string, d.drug, d.dose))),
    ),
  ];
  return {
    sex: (calf.sex === "H" ? "H" : "M") as Sexo,
    dates: {
      birth: calf.birthDateTime,
      admittedAt: calf.admittedAt,
      recriaAdmittedAt,
      recriaExitedAt: recriaAdmittedAt ? lastEvent(calf, "RECRIA_EXITED") : null,
      deathAt: calf.deathAt,
    },
    doses,
    feeding: { moves: extras.moves.map((m) => ({ at: m.movedAt, penNumber: m.toPenNumber })), changesByPen: extras.changesByPen },
  };
}

/** The diet of each Recría pen over time, keyed by pen number; a diet name without a price list id is null. */
async function loadPenDiets(sources: CostSources): Promise<Record<number, DietChangeInput[]>> {
  const [pens, diets] = await Promise.all([sources.listPens(), sources.listDiets()]);
  const dietId = new Map(diets.map((d) => [normalizeName(d.name), d.id]));
  const byPen: Record<number, DietChangeInput[]> = {};
  for (const pen of pens) {
    const changes = await sources.listDietChanges(pen.id);
    byPen[pen.number] = changes.map((c) => ({ at: c.changedAt, dietId: dietId.get(normalizeName(c.toDietName)) ?? null, kg: c.toKg }));
  }
  return byPen;
}

/** Batches of 8 (as 008); an animal that fails to load is counted, not shown with partial data. */
export async function loadCostRecords(
  sources: CostSources,
  cancelled: () => boolean = () => false,
): Promise<{ records: AnimalRecord[]; failed: number }> {
  const summaries = await sources.listCalves();
  const needsRecria = summaries.some((s) => REACHED_RECRIA.includes(s.status));
  const changesByPen = needsRecria ? await loadPenDiets(sources) : {};

  const records: AnimalRecord[] = [];
  let failed = 0;
  for (let i = 0; i < summaries.length && !cancelled(); i += BATCH) {
    const batch = summaries.slice(i, i + BATCH);
    const results = await Promise.allSettled(
      batch.map(async ({ id, status }) => {
        const inRecria = REACHED_RECRIA.includes(status);
        const [calf, treatments, moves, weighings] = await Promise.all([
          sources.getCalf(id),
          sources.listTreatments(id),
          inRecria ? sources.listPenMoves(id) : Promise.resolve([]),
          inRecria ? sources.listWeighings(id) : Promise.resolve([]),
        ]);
        const input = toCostInput(calf, { treatments, moves, weighings, changesByPen });
        return { id, caravana: calf.caravana, senasaId: calf.senasaId, status: calf.status, guacheraExitedAt: calf.exitedAt, input };
      }),
    );
    for (const result of results) {
      if (result.status === "fulfilled") records.push(result.value);
      else failed++;
    }
  }
  return { records, failed };
}
