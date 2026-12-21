import { formatAnimalId } from "../../../utils/ids";
import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { CheckCheck } from "lucide-react";
import { changeIdentification } from "../../../api/calves";
import { describeError, listArrivals, receiveArrivals } from "../adapters/recriaApi.ts";
import { calfName, receivePlan, type ArrivalGroup, type CalfDecision } from "../domain/receive.ts";
import type { Pen } from "../domain/types.ts";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { ALERT, FIELD, LABEL, PRIMARY } from "./formStyles";
import PenSelect from "./PenSelect";

interface ArrivalGroupsProps {
  pens: Pen[];
  performedBy: string;
  /** Called after a reception, to refresh the area and show the message. */
  onReceived: (message: string) => void | Promise<void>;
}

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("es-AR");
}

/**
 * "Listos para ingresar" (spec 024 S5): what guachera sent, by group. The receiver
 * accepts the whole group or rejects some animals, each with its reason; rejected
 * animals go back to guachera.
 */
export default function ArrivalGroups({ pens, performedBy, onReceived }: ArrivalGroupsProps) {
  const [groups, setGroups] = useState<ArrivalGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setGroups(await listArrivals());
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

  if (loading) return <p className="text-sm text-muted-foreground">Cargando terneros…</p>;
  if (error) {
    return (
      <p role="alert" className={ALERT}>
        No pudimos cargar los terneros enviados. {error}{" "}
        <button type="button" onClick={() => void refresh()} className="font-semibold underline">
          Reintentar ahora
        </button>
      </p>
    );
  }
  if (groups.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
        <p className="font-medium text-foreground">No hay terneros listos para ingresar.</p>
        <p className="mt-1 text-sm text-muted-foreground">Aparecen acá cuando Guachera registra el egreso.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <GroupCard
          key={group.groupId ?? "sin-grupo"}
          group={group}
          pens={pens}
          performedBy={performedBy}
          onReceived={async (message) => {
            await refresh();
            await onReceived(message);
          }}
        />
      ))}
    </div>
  );
}

function GroupCard({
  group,
  pens,
  performedBy,
  onReceived,
}: {
  group: ArrivalGroup;
  pens: Pen[];
  performedBy: string;
  onReceived: (message: string) => Promise<void>;
}) {
  const uid = useId();
  const [decisions, setDecisions] = useState<Record<string, CalfDecision>>({});
  const [penId, setPenId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const plan = receivePlan(group, decisions, penId);
  // Long groups are paged; decisions are kept by calf id, so every page counts in the plan.
  const pg = usePagination(group.calves);
  const title = group.groupId
    ? `Grupo de ${group.calves.length} ${group.calves.length === 1 ? "animal" : "animales"}`
    : "Enviados de a uno";
  const sent = [group.sentBy ? `Enviado por ${group.sentBy}` : null, fmtDate(group.sentAt)].filter(Boolean).join(" · ");

  function decide(id: string, change: Partial<CalfDecision>) {
    setDecisions((prev) => ({ ...prev, [id]: { ...(prev[id] ?? { accept: true, reason: "" }), ...change } }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError(plan.error);
    if (plan.error) return;
    setSaving(true);
    try {
      // S7: new caravana/botón first, so the calf enters recría already re-identified.
      for (const change of plan.idChanges) {
        await changeIdentification(change.calfId, { caravana: change.caravana, senasaId: change.senasaId, performedBy });
      }
      const result = await receiveArrivals({
        penId: plan.accepted.length > 0 ? penId : undefined,
        accepted: plan.accepted,
        rejected: plan.rejected,
        performedBy,
      });
      const parts = [
        result.admitted > 0 ? `${result.admitted} ${result.admitted === 1 ? "ingresó" : "ingresaron"} a Recría` : null,
        result.rejected > 0
          ? `${result.rejected} ${result.rejected === 1 ? "rechazado volvió" : "rechazados volvieron"} a Guachera`
          : null,
      ].filter(Boolean);
      setDecisions({});
      await onReceived(`${parts.join(" y ")}.`);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`${uid}-title`}
      className="space-y-3 rounded-xl border border-border bg-card p-4"
    >
      <header>
        <h3 id={`${uid}-title`} className="font-semibold text-foreground">
          {title}
        </h3>
        {sent ? <p className="text-sm text-muted-foreground">{sent}</p> : null}
      </header>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {pg.items.map((calf) => {
          const decision = decisions[calf.id] ?? { accept: true, reason: "" };
          return (
            <li key={calf.id} className="space-y-2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="whitespace-nowrap font-mono text-lg font-bold">{calfName(calf)}</p>
                <fieldset className="flex gap-2">
                  <legend className="sr-only">¿Recibir a {calfName(calf)}?</legend>
                  <label
                    className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold touch-manipulation ${
                      decision.accept ? "border-primary bg-primary/10" : "border-border"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`decision-${calf.id}`}
                      checked={decision.accept}
                      onChange={() => decide(calf.id, { accept: true })}
                    />
                    Recibir
                  </label>
                  <label
                    className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold touch-manipulation ${
                      decision.accept ? "border-border" : "border-red-400 bg-red-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`decision-${calf.id}`}
                      checked={!decision.accept}
                      onChange={() => decide(calf.id, { accept: false })}
                    />
                    Rechazar
                  </label>
                </fieldset>
              </div>
              {decision.accept ? (
                <fieldset className="space-y-2">
                  <legend className={LABEL}>
                    Identificación: caravana {formatAnimalId(calf.caravana)} · botón {formatAnimalId(calf.senasaId)}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    <label
                      className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm touch-manipulation ${
                        decision.idOk === true ? "border-primary bg-primary/10" : "border-border"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`id-${calf.id}`}
                        checked={decision.idOk === true}
                        onChange={() => decide(calf.id, { idOk: true })}
                      />
                      Coinciden
                    </label>
                    <label
                      className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm touch-manipulation ${
                        decision.idOk === false ? "border-amber-400 bg-amber-50" : "border-border"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`id-${calf.id}`}
                        checked={decision.idOk === false}
                        onChange={() => decide(calf.id, { idOk: false })}
                      />
                      Perdió caravana o botón
                    </label>
                  </div>
                  {decision.idOk === false ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label className="block">
                        <span className={LABEL}>Caravana nueva</span>
                        <input
                          name={`newCaravana-${calf.id}`}
                          value={decision.newCaravana ?? ""}
                          onChange={(e) => decide(calf.id, { newCaravana: e.target.value })}
                          maxLength={32}
                          autoComplete="off"
                          placeholder="Vacío si no la perdió"
                          className={`${FIELD} border-border`}
                        />
                      </label>
                      <label className="block">
                        <span className={LABEL}>Botón nuevo</span>
                        <input
                          name={`newSenasa-${calf.id}`}
                          value={decision.newSenasa ?? ""}
                          onChange={(e) => decide(calf.id, { newSenasa: e.target.value })}
                          inputMode="numeric"
                          maxLength={10}
                          autoComplete="off"
                          placeholder="Vacío si no lo perdió"
                          className={`${FIELD} border-border`}
                        />
                      </label>
                    </div>
                  ) : null}
                </fieldset>
              ) : (
                <label className="block">
                  <span className={LABEL}>Motivo del rechazo</span>
                  <input
                    name={`reason-${calf.id}`}
                    value={decision.reason}
                    onChange={(e) => decide(calf.id, { reason: e.target.value })}
                    maxLength={500}
                    autoComplete="off"
                    placeholder="Ej.: Diarrea, bajo peso…"
                    className={`${FIELD} border-border`}
                  />
                </label>
              )}
            </li>
          );
        })}
      </ul>
      <Pagination page={pg} onPageChange={pg.setPage} label="animales del grupo" />
      {plan.accepted.length > 0 ? (
        <PenSelect id={`${uid}-pen`} label="Corral de destino" pens={pens} value={penId} onChange={setPenId} />
      ) : null}
      {error ? (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <CheckCheck size={15} aria-hidden="true" />
        {saving
          ? "Registrando…"
          : plan.rejected.length === 0
            ? `Recibir ${plan.accepted.length === group.calves.length && group.calves.length > 1 ? "todo el grupo" : `${plan.accepted.length}`}`
            : `Recibir ${plan.accepted.length} y rechazar ${plan.rejected.length}`}
      </button>
    </form>
  );
}
