import { useCallback, useEffect, useState } from "react";
import { describeError, listDiets, listPens } from "../adapters/recriaApi.ts";
import type { Diet, Pen } from "../domain/types.ts";

/** The pens (with diet, animals and last reading) and the diet catalogue. */
export function usePens() {
  const [pens, setPens] = useState<Pen[]>([]);
  const [diets, setDiets] = useState<Diet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [p, d] = await Promise.all([listPens(), listDiets()]);
      setPens(p);
      setDiets(d);
      setError(null);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { pens, diets, loading, error, refresh };
}
