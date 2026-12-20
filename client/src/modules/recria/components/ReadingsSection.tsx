import { useId, useState } from "react";
import { ALERT } from "./formStyles";
import { readingLabel } from "../domain/pens.ts";
import type { Pen } from "../domain/types.ts";
import PenSelect from "./PenSelect";
import ReadingForm from "./ReadingForm";

interface ReadingsSectionProps {
  pens: Pen[];
  loading: boolean;
  error: string | null;
  performedBy: string;
  onSaved: (message: string) => void | Promise<void>;
}

/** Operator entry: pick a pen and register its feed-bunk reading; no diets or moves. */
export default function ReadingsSection({ pens, loading, error, performedBy, onSaved }: ReadingsSectionProps) {
  const uid = useId();
  const [penId, setPenId] = useState("");
  const pen = pens.find((p) => p.id === penId) ?? null;

  return (
    <section aria-labelledby={`${uid}-title`} className="mt-8 space-y-4 border-t border-border pt-6">
      <h2 id={`${uid}-title`} className="font-serif text-xl text-foreground">
        Lectura de comederos
      </h2>
      {error ? <p role="alert" className={ALERT}>{error}</p> : null}
      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando corrales…</p>
      ) : (
        <div className="max-w-md space-y-4 rounded-xl border border-border bg-card p-4">
          <PenSelect id={`${uid}-pen`} label="Corral" pens={pens} value={penId} onChange={setPenId} />
          {pen ? (
            <>
              <p className="text-sm text-muted-foreground">
                {pen.diet?.name ?? "Sin dieta"} · Última lectura:{" "}
                {pen.lastReading ? `${pen.lastReading.score} (${readingLabel(pen.lastReading.score)})` : "sin lecturas"}
              </p>
              <ReadingForm key={pen.id} penId={pen.id} penName={pen.name} performedBy={performedBy} onSaved={onSaved} />
            </>
          ) : null}
        </div>
      )}
    </section>
  );
}
