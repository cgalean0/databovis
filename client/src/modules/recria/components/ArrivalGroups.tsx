import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { CheckCheck, ChevronDown, ChevronUp } from "lucide-react";
import { getCalf, type CalfResponse } from "../../../api/calves";
import { listTreatmentsByCalf, type TreatmentJson } from "../../../api/treatments";
import { toTernero } from "../../../api/adapters";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { animalNumber, animalNumberKind, formatAnimalId } from "../../../utils/ids";
import { describeError, listArrivals, receiveArrivals } from "../adapters/recriaApi.ts";
import {
  ARRIVAL_PAGE_SIZE,
  arrivalGroups,
  receivePlan,
  type CalfChoice,
  type ShownGroup,
} from "../domain/receive.ts";
import type { Pen, ReadyCalf } from "../domain/types.ts";
import { ALERT, FIELD, LABEL, PRIMARY } from "./formStyles";
import PenSelect from "./PenSelect";

interface ArrivalGroupsProps {
  pens: Pen[];
  performedBy: string;
  /** Called after a reception, to refresh the area and show the message. */
  onReceived: (message: string) => void | Promise<void>;
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("es-AR");
}

/**
 * "Listos para ingresar": what guachera sent, always by group (a calf that came alone is a group
 * of one). The receiver checks the calves that go into a pen, or rejects some with a reason;
 * the others keep waiting, so one group can be split among pens.
 */
export default function ArrivalGroups({ pens, performedBy, onReceived }: ArrivalGroupsProps) {
  const [groups, setGroups] = useState<ShownGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Groups are paged too: calves that came alone are one group each and can be many.
  const groupPage = usePagination(groups, ARRIVAL_PAGE_SIZE);

  const refresh = useCallback(async () => {
    try {
      setGroups(arrivalGroups(await listArrivals()));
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
      {groupPage.items.map((group) => (
        <GroupCard
          key={group.key}
          group={group}
          pens={pens}
          performedBy={performedBy}
          onReceived={async (message) => {
            await refresh();
            await onReceived(message);
          }}
        />
      ))}
      <Pagination page={groupPage} onPageChange={groupPage.setPage} label="grupos" />
    </div>
  );
}

function GroupCard({
  group,
  pens,
  performedBy,
  onReceived,
}: {
  group: ShownGroup;
  pens: Pen[];
  performedBy: string;
  onReceived: (message: string) => Promise<void>;
}) {
  const uid = useId();
  const [choices, setChoices] = useState<Record<string, CalfChoice | undefined>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [penId, setPenId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const plan = receivePlan(group, choices, penId);
  // Choices are kept by calf id, so every page counts in the plan.
  const pg = usePagination(group.calves, ARRIVAL_PAGE_SIZE);
  const n = group.calves.length;
  const title = `Grupo de ${n} ${n === 1 ? "animal" : "animales"}`;
  const sent = [group.sentBy ? `Enviado por ${group.sentBy}` : null, fmtDate(group.sentAt)].filter(Boolean).join(" · ");
  const checkedCount = Object.values(choices).filter((c) => c?.mode === "ingresar").length;
  const allChecked = checkedCount === n;

  function choose(id: string, choice: CalfChoice | undefined) {
    setChoices((prev) => ({ ...prev, [id]: choice }));
    setError(null);
  }

  function toggleAll() {
    setChoices(allChecked ? {} : Object.fromEntries(group.calves.map((c) => [c.id, { mode: "ingresar", reason: "" }])));
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError(plan.error);
    if (plan.error) return;
    setSaving(true);
    try {
      const result = await receiveArrivals({
        penId: plan.accepted.length > 0 ? penId : undefined,
        accepted: plan.accepted,
        rejected: plan.rejected,
        performedBy,
      });
      const penName = pens.find((p) => p.id === penId)?.name;
      const parts = [
        result.admitted > 0
          ? `${result.admitted} ${result.admitted === 1 ? "ingresó" : "ingresaron"} a Recría${penName ? ` (${penName})` : ""}`
          : null,
        result.rejected > 0
          ? `${result.rejected} ${result.rejected === 1 ? "rechazado volvió" : "rechazados volvieron"} a Guachera`
          : null,
      ].filter(Boolean);
      setChoices({});
      await onReceived(`${parts.join(" y ")}.`);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setSaving(false);
    }
  }

  const submitLabel =
    plan.accepted.length > 0 && plan.rejected.length > 0
      ? `Ingresar ${plan.accepted.length} y rechazar ${plan.rejected.length}`
      : plan.rejected.length > 0
        ? `Rechazar ${plan.rejected.length}`
        : `Ingresar ${plan.accepted.length || ""} al corral`.replace("  ", " ");

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`${uid}-title`}
      className="space-y-3 rounded-xl border border-border bg-card p-4"
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id={`${uid}-title`} className="font-semibold text-foreground">
            {title}
          </h3>
          {sent ? <p className="text-sm text-muted-foreground">{sent}</p> : null}
        </div>
        {n > 1 ? (
          <label className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold touch-manipulation">
            <input type="checkbox" checked={allChecked} onChange={toggleAll} className="size-5" />
            Ingresar todos
          </label>
        ) : null}
      </header>
      <ul className="space-y-3">
        {pg.items.map((calf) => (
          <CalfRow
            key={calf.id}
            calf={calf}
            choice={choices[calf.id]}
            open={open === calf.id}
            onToggleOpen={() => setOpen((prev) => (prev === calf.id ? null : calf.id))}
            onChoose={(choice) => choose(calf.id, choice)}
          />
        ))}
      </ul>
      <Pagination page={pg} onPageChange={pg.setPage} label="animales del grupo" />
      {plan.accepted.length > 0 || checkedCount > 0 ? (
        <PenSelect id={`${uid}-pen`} label="Corral de destino" pens={pens} value={penId} onChange={setPenId} />
      ) : null}
      {error ? (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={saving} className={PRIMARY}>
        <CheckCheck size={15} aria-hidden="true" />
        {saving ? "Registrando…" : submitLabel}
      </button>
    </form>
  );
}

function CalfRow({
  calf,
  choice,
  open,
  onToggleOpen,
  onChoose,
}: {
  calf: ReadyCalf;
  choice: CalfChoice | undefined;
  open: boolean;
  onToggleOpen: () => void;
  onChoose: (choice: CalfChoice | undefined) => void;
}) {
  const detailId = useId();
  const number = animalNumber(calf);
  const kind = animalNumberKind(calf);
  const checked = choice?.mode === "ingresar";
  const rejecting = choice?.mode === "rechazar";
  const male = calf.sex === "M";
  // Same card as Guachera's "Animales": selected = white with a dark ring (design "Card de animal").
  const tone = checked
    ? "bg-white ring-2 ring-foreground"
    : rejecting
      ? "bg-red-50/60 ring-2 ring-red-300"
      : "bg-card ring-1 ring-border shadow-sm";
  return (
    <li className={`rounded-[18px] p-3 md:pl-2 ${tone}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 md:flex-nowrap md:gap-3">
        <label className="order-1 flex h-11 w-7 flex-none cursor-pointer items-center justify-center md:w-11">
          <input
            type="checkbox"
            aria-label={`Ingresar ${kind.toLowerCase()} ${number} a Recría`}
            checked={checked}
            onChange={(e) => onChoose(e.target.checked ? { mode: "ingresar", reason: "" } : undefined)}
            className="size-5 cursor-pointer accent-foreground"
          />
        </label>
        <div className="order-2 min-w-0 md:flex md:items-center md:gap-3">
          <p className="text-[10px] font-medium uppercase leading-3 tracking-[1.2px] text-muted-foreground">{kind}</p>
          <p className="whitespace-nowrap font-mono text-[30px] font-bold leading-8 tracking-tight tabular-nums text-foreground">
            {number}
          </p>
        </div>
        <div className="order-5 flex basis-full items-center gap-1.5 md:order-3 md:flex-1 md:basis-auto md:gap-2 md:pl-2">
          <span
            className={`rounded-full px-[11px] py-[3px] text-xs font-semibold ${male ? "bg-blue-100 text-blue-800" : "bg-pink-100 text-pink-800"}`}
          >
            {male ? "Macho" : "Hembra"}
          </span>
          <span className="hidden rounded-full bg-muted px-[11px] py-[3px] text-xs font-semibold text-muted-foreground md:inline">
            Guachera
          </span>

        </div>
        <button
          type="button"
          aria-pressed={rejecting}
          onClick={() => onChoose(rejecting ? undefined : { mode: "rechazar", reason: "" })}
          className="order-3 ml-auto h-11 flex-none rounded-full touch-manipulation md:order-4 md:ml-3"
        >
          <span className="block rounded-full border border-red-200 bg-red-50 px-3 py-[5px] text-xs font-semibold text-red-700">
            {rejecting ? "No rechazar" : "Rechazar"}
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-controls={detailId}
          aria-label={`${open ? "Ocultar" : "Ver"} detalle de la ${kind.toLowerCase()} ${number}`}
          className="order-4 flex h-11 w-7 flex-none items-center justify-center rounded-[10px] text-muted-foreground touch-manipulation md:order-5 md:w-11"
        >
          {open ? <ChevronUp size={20} aria-hidden="true" /> : <ChevronDown size={20} aria-hidden="true" />}
        </button>
      </div>
      {rejecting ? (
        <label className="mt-2 block">
          <span className={LABEL}>Motivo del rechazo</span>
          <input
            name={`reason-${calf.id}`}
            value={choice.reason}
            onChange={(e) => onChoose({ mode: "rechazar", reason: e.target.value })}
            maxLength={500}
            autoComplete="off"
            placeholder="Ej.: Diarrea, bajo peso…"
            className={`${FIELD} border-border`}
          />
        </label>
      ) : null}
      {open ? (
        <div id={detailId} className="mt-3 border-t border-border pt-3">
          <CalfInfo calfId={calf.id} />
        </div>
      ) : null}
    </li>
  );
}

/** Everything known about the calf before it enters recría: birth, guachera and its treatments. */
function CalfInfo({ calfId }: { calfId: string }) {
  const [calf, setCalf] = useState<CalfResponse | null>(null);
  const [treatments, setTreatments] = useState<TreatmentJson[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([getCalf(calfId), listTreatmentsByCalf(calfId)])
      .then(([c, t]) => {
        if (!alive) return;
        setCalf(c);
        setTreatments(t);
      })
      .catch((e) => alive && setError(describeError(e)));
    return () => {
      alive = false;
    };
  }, [calfId]);

  if (error) return <p role="alert" className={ALERT}>No pudimos cargar la información. {error}</p>;
  if (!calf) return <p className="text-sm text-muted-foreground">Cargando información…</p>;
  const t = toTernero(calf);
  const yesNo = (v: boolean) => (v ? "Sí" : "No");
  const problems = [
    t.dificultadRespiratoria && "dificultad respiratoria",
    t.debilidad && "debilidad",
    t.malformaciones && "malformaciones",
    t.partoDistocico && "parto distócico",
  ].filter(Boolean);
  const rows: [string, string][] = [
    ["Caravana", formatAnimalId(calf.caravana)],
    ["Botón", formatAnimalId(calf.senasaId)],
    ["Nacimiento", `${fmtDate(calf.birthDateTime)} · ${t.tipoParto || "—"}`],
    ["Peso al nacer", calf.weightKg != null ? `${calf.weightKg} kg` : "—"],
    ["Madre", formatAnimalId(calf.motherCow)],
    ["Calostro", calf.colostrumGiven ? `Sí${calf.colostrumBrix != null ? ` · ${calf.colostrumBrix} °Brix` : ""}` : "No"],
    ["Estado al nacer", `${t.estadoGeneral} · mucosas ${t.colorMucosas} · succión ${t.reflejoSuccion}`],
    ["Se para", yesNo(calf.stands)],
    ["Problemas", problems.length ? problems.join(", ") : "Ninguno"],
    ["Ingreso a Guachera", calf.admittedAt ? `${fmtDate(calf.admittedAt)}${calf.admissionWeightKg != null ? ` · ${calf.admissionWeightKg} kg` : ""}` : "—"],
    ["Egreso de Guachera", fmtDate(calf.exitedAt) || "—"],
  ];
  return (
    <div className="space-y-3 text-sm">
      <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-border/60 py-1 sm:block sm:border-0">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-right font-medium text-foreground sm:text-left">{v}</dd>
          </div>
        ))}
      </dl>
      {calf.notes ? <p className="text-muted-foreground">Notas: {calf.notes}</p> : null}
      <div>
        <p className={LABEL}>Datos clínicos · tratamientos</p>
        {treatments.length === 0 ? (
          <p className="mt-1 text-muted-foreground">Sin tratamientos registrados.</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {treatments.map((tr) => (
              <li key={tr.id} className="rounded-lg border border-border px-3 py-2">
                <p className="font-semibold text-foreground">
                  {tr.pathology || tr.reason} <span className="font-normal text-muted-foreground">· {tr.area}</span>
                </p>
                <p className="text-muted-foreground">
                  {tr.drugs.map((d) => `${d.drug} ${d.dose}`).join(", ") || "Sin fármacos"} · desde {fmtDate(tr.startedAt)}
                  {tr.endedOn ? ` hasta ${fmtDate(tr.endedOn)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
