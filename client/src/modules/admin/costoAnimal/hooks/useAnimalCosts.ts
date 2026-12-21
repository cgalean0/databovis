import { useCallback, useEffect, useMemo, useState } from "react";
import { getCalf, listCalves } from "../../../../api/calves";
import { listTreatmentsByCalf } from "../../../../api/treatments";
import { listDietChanges, listDiets, listPenMoves, listPens, listWeighings } from "../../../recria";
import { costSettingsRepository } from "../../costos/repository";
import type { CostSettings } from "../../costos/domain/types";
import { loadCostRecords, type AnimalRecord, type CostSources } from "../data/costRecords";
import { animalCost, type AnimalCost } from "../domain/animalCost";

const SOURCES: CostSources = {
  listCalves: () => listCalves(),
  getCalf,
  listTreatments: listTreatmentsByCalf,
  listPenMoves,
  listWeighings,
  listPens,
  listDietChanges,
  listDiets,
};

/**
 * Animals and their cost (spec 026, T13). The data is read once, with a fixed
 * cut at load time; a price change in Precios recalculates without reloading.
 */
export function useAnimalCosts() {
  const repository = costSettingsRepository();
  const [settings, setSettings] = useState<CostSettings | null>(null);
  const [data, setData] = useState<{ records: AnimalRecord[]; failed: number; now: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const read = () => void repository.getSnapshot().then(setSettings, () => setError("No se pudieron leer los precios."));
    read();
    return repository.subscribe(read);
  }, [repository]);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    const now = Date.now();
    loadCostRecords(SOURCES, () => cancelled).then(
      ({ records, failed }) => !cancelled && setData({ records, failed, now }),
      () => !cancelled && setError("No se pudieron leer los animales del servidor."),
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const costs = useMemo(() => {
    const map = new Map<string, AnimalCost | null>();
    if (!data || !settings) return map;
    for (const record of data.records) map.set(record.id, animalCost(record.input, settings, data.now));
    return map;
  }, [data, settings]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { records: data?.records ?? [], failed: data?.failed ?? 0, now: data?.now ?? null, costs, loading: !error && (!data || !settings), error, reload };
}
