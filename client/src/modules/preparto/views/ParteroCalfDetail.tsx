import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, CheckCircle, Pencil } from "lucide-react";
import { ApiRequestError, getCalf, type CalfResponse } from "../../../api/calves";
import AnimalNumber from "../../../components/ui/AnimalNumber";
import { StatusPill } from "../../../components/ui/display";
import type { Ternero } from "../../../types";
import { formatAnimalId } from "../../../utils/ids";

interface ParteroCalfDetailProps {
  /** The calf as the list knows it; the full record is loaded from the server. */
  ternero: Ternero;
  /** Changes after an action so the record is loaded again. */
  reloadKey: number;
  onBack: () => void;
  onEdit: (calf: CalfResponse) => void;
  onMarkListo: (id: string) => void | Promise<void>;
  onRequestDeath: (t: Ternero) => void;
}

const GENERAL_STATE: Record<string, string> = { ESTABLE: "Estable", DEPRIMIDO: "Deprimido", CRITICO: "Crítico" };
const MUCOUS: Record<string, string> = { ROSADO: "Rosado", PALIDO: "Pálido", CIANOTICO: "Cianótico", ICTERICO: "Ictérico" };
const REFLEX: Record<string, string> = { NORMAL: "Normal", DEBIL: "Débil", AUSENTE: "Ausente" };

function dateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const [date, time = ""] = value.split("T");
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y} ${time.slice(0, 5)}`.trim();
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <h2 className="border-b border-border bg-muted px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </h2>
      <dl className="divide-y divide-border">{children}</dl>
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-base font-medium text-foreground">{value}</dd>
    </div>
  );
}

function yesNo(value: boolean): string {
  return value ? "Sí" : "No";
}

/**
 * Feature 025 S4: the partero's screen for one calf (opened by tapping its card):
 * the whole record and the three actions, edit, mark ready and register death.
 */
export default function ParteroCalfDetail({
  ternero,
  reloadKey,
  onBack,
  onEdit,
  onMarkListo,
  onRequestDeath,
}: ParteroCalfDetailProps) {
  const [calf, setCalf] = useState<CalfResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    getCalf(ternero.id)
      .then((loaded) => {
        if (alive) setCalf(loaded);
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof ApiRequestError ? e.message : "No se pudo conectar con el servidor.");
      });
    return () => {
      alive = false;
    };
  }, [ternero.id, reloadKey]);

  const inPreparto = calf?.status === "EN_PREPARTO";
  const canMarkListo = inPreparto && !calf?.readyByPartero;

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="sticky top-0 z-10 bg-primary shadow-sm">
        <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-3 md:max-w-3xl">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver a mis registros"
            className="flex size-11 items-center justify-center rounded-full text-primary-foreground/80 hover:bg-primary-foreground/10"
          >
            <ArrowLeft size={22} />
          </button>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary-foreground/60">Ficha del ternero</p>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-4 p-4 pb-40 md:max-w-3xl">
        <div className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div>
            <AnimalNumber animal={ternero} showKind />
            {ternero.caravana?.trim() ? (
              <p className="mt-1 text-sm text-muted-foreground">Btn: {formatAnimalId(ternero.senasaId)}</p>
            ) : null}
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${
                ternero.sexo === "H" ? "bg-pink-100 text-pink-800" : "bg-blue-100 text-blue-800"
              }`}
            >
              {ternero.sexo === "H" ? "Hembra" : "Macho"}
            </span>
            {/* The area is not shown: the partero knows the calf is in preparto. */}
            {ternero.estadoPreparto !== "EN_PREPARTO" ? <StatusPill estado={ternero.estadoPreparto} /> : null}
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        ) : !calf ? (
          <p className="text-sm text-muted-foreground">Cargando ficha…</p>
        ) : (
          <>
            <Section title="Parto">
              <Row label="Nacimiento" value={<span className="font-mono">{dateTime(calf.birthDateTime)}</span>} />
              <Row label="Tipo de parto" value={calf.birthType} />
              <Row label="Madre" value={<span className="font-mono">{formatAnimalId(calf.motherCow)}</span>} />
            </Section>
            <Section title="Identificación">
              <Row label="Botón" value={<span className="font-mono">{formatAnimalId(calf.senasaId)}</span>} />
              <Row label="Caravana" value={<span className="font-mono">{formatAnimalId(calf.caravana)}</span>} />
              <Row label="Peso al nacer" value={calf.weightKg == null ? "—" : `${calf.weightKg} kg`} />
            </Section>
            <Section title="Calostro">
              <Row label="Calostrado" value={yesNo(calf.colostrumGiven)} />
              {calf.colostrumGiven ? (
                <>
                  <Row label="Hora" value={<span className="font-mono">{calf.colostrumTime?.slice(0, 5) ?? "—"}</span>} />
                  <Row label="Brix" value={calf.colostrumBrix ?? "—"} />
                  <Row label="Madre donante" value={<span className="font-mono">{formatAnimalId(calf.colostrumDonorCow)}</span>} />
                </>
              ) : null}
            </Section>
            <Section title="Evaluación clínica">
              <Row label="Estado general" value={GENERAL_STATE[calf.generalState] ?? calf.generalState} />
              <Row label="Reflejo de succión" value={REFLEX[calf.suctionReflex] ?? calf.suctionReflex} />
              <Row label="Color de mucosas" value={MUCOUS[calf.mucousColor] ?? calf.mucousColor} />
              <Row label="Se para" value={yesNo(calf.stands)} />
            </Section>
            <Section title="Tratamientos pre-parto">
              {(calf.treatments ?? []).length === 0 ? (
                <Row label="Sin tratamientos" value="" />
              ) : (
                (calf.treatments ?? []).map((t) => (
                  <Row
                    key={`${t.drug}-${t.appliedAt}`}
                    label={t.drug}
                    value={
                      <span className="font-mono">
                        {t.dose} · {t.appliedAt.slice(0, 5)}
                      </span>
                    }
                  />
                ))
              )}
            </Section>
            <Section title="Factores de riesgo">
              <Row label="Dificultad respiratoria" value={yesNo(calf.breathingDifficulty)} />
              <Row label="Debilidad" value={yesNo(calf.weakness)} />
              <Row label="Malformaciones" value={yesNo(calf.malformations)} />
              <Row label="Parto distócico" value={yesNo(calf.dystocicBirth)} />
            </Section>
            {calf.notes ? (
              <Section title="Notas">
                <p className="px-4 py-3 text-base text-foreground">{calf.notes}</p>
              </Section>
            ) : null}
          </>
        )}
      </main>

      {calf && inPreparto ? (
        <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 p-4 backdrop-blur-sm">
          <div className="mx-auto grid max-w-lg gap-2 md:max-w-3xl">
            <button
              type="button"
              onClick={() => onEdit(calf)}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary text-base font-semibold text-primary-foreground touch-manipulation hover:bg-primary/90"
            >
              <Pencil size={18} /> Editar información
            </button>
            <div className="flex gap-2">
              {canMarkListo ? (
                <button
                  type="button"
                  onClick={() => void onMarkListo(calf.id)}
                  className="flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-100 px-2 text-[16px] font-medium text-emerald-700 touch-manipulation hover:bg-emerald-200"
                >
                  <CheckCircle size={18} /> Marcar LISTO
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => onRequestDeath(ternero)}
                className="flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-red-200 bg-red-50 px-2 text-[16px] font-medium text-red-700 touch-manipulation hover:bg-red-100"
              >
                <AlertTriangle size={18} /> Registrar muerte
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
