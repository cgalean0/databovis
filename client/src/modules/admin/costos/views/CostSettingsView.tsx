import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { History, Pencil, Tags } from "lucide-react";
import type { Usuario } from "../../../../types/ternero";
import { listDiets } from "../../../recria";
import AliasesDialog from "../components/AliasesDialog";
import DietBasisDialog from "../components/DietBasisDialog";
import PriceChangeDialog, { primaryButtonClass, secondaryButtonClass } from "../components/PriceChangeDialog";
import { useCostSettings } from "../hooks/useCostSettings";
import { costSettingsRepository } from "../repository";
import type { DietBasis, DrugPresentation, PriceSource } from "../domain/types";
import { cpiRows, DIET_BASIS_LABEL, dietRows, drugRows, formatChangeValue, formatMoney, formatPresentation, historyRows, milkRows, type ServerDiet } from "./presenters";

type Tab = "leche" | "medicamentos" | "dietas" | "inflacion" | "historial";
const TABS: { id: Tab; label: string }[] = [
  { id: "leche", label: "Leche" },
  { id: "medicamentos", label: "Medicamentos" },
  { id: "dietas", label: "Dietas" },
  { id: "inflacion", label: "Inflación" },
  { id: "historial", label: "Historial" },
];

/** What the price dialog is editing. */
type Editing =
  | { kind: "milk" }
  | { kind: "drug"; id: string; name: string; current: DrugPresentation | null }
  | { kind: "diet"; dietId: string; name: string; current: number | null }
  | { kind: "cpi" };

const smallButtonClass = secondaryButtonClass.replace("px-4 py-2", "px-2.5 py-1 text-xs");

/** Recría diets from the server (spec 021); null while loading or when the server is not reachable. */
function useServerDiets(): { diets: ServerDiet[] | null; failed: boolean } {
  const [diets, setDiets] = useState<ServerDiet[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    listDiets().then((d) => alive && setDiets(d), () => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);
  return { diets, failed };
}

const DATE = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const formatDate = (iso: string) => DATE.format(new Date(`${iso}T00:00:00`));

const thClass = "px-3 py-2 text-left text-[11px] font-mono uppercase tracking-widest text-muted-foreground";

// Below `lg` (phones and tablets) each table row becomes a card: the header hides and every cell
// shows its own label from `data-label`, so nothing scrolls sideways on a phone.
const tableClass = "w-full text-sm max-lg:block";
const theadClass = "border-b border-border max-lg:hidden";
const tbodyClass = "divide-y divide-border max-lg:block";
const trClass = "max-lg:block max-lg:space-y-1.5 max-lg:px-4 max-lg:py-3";
const tdClass = "px-3 py-2.5 align-top max-lg:p-0";
/** A value cell: label on the left, value on the right, on phones and tablets. */
const valueCell = `${tdClass} max-lg:flex max-lg:items-baseline max-lg:justify-between max-lg:gap-3 max-lg:text-right max-lg:before:content-[attr(data-label)] max-lg:before:shrink-0 max-lg:before:text-left max-lg:before:font-sans max-lg:before:text-xs max-lg:before:text-muted-foreground`;
/** The row title: full width, no label. */
const titleCell = `${tdClass} max-lg:block max-lg:min-w-0`;
/** Long text (sources): label above, text below. */
const blockCell = `${tdClass} max-lg:block max-lg:min-w-0 max-lg:before:block max-lg:before:content-[attr(data-label)] max-lg:before:text-xs max-lg:before:text-muted-foreground`;
/** Row buttons: below `lg`, a row of buttons at the bottom of the card. */
const actionsCell = `${tdClass} max-lg:block max-lg:pt-1.5`;

function Source({ source }: { source?: PriceSource }) {
  if (!source) return <span className="text-muted-foreground">Cargado por un usuario</span>;
  return (
    <span className="text-xs text-muted-foreground break-words">
      {source.url ? (
        <a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
          {source.label}
        </a>
      ) : (
        source.label
      )}
      {source.cpiAdjusted && ` · actualizado por IPC desde ${formatMoney(source.cpiAdjusted.originalPrice)} (${source.cpiAdjusted.originalMonth})`}
      {source.note && ` · ${source.note}`}
    </span>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-border bg-card overflow-x-auto">{children}</div>;
}

/** Admin › Configuración de costos (spec 025, T15). */
export default function CostSettingsView({ currentUser }: { currentUser: Pick<Usuario, "email" | "nombre" | "rol"> }) {
  const repository = useMemo(() => costSettingsRepository(), []);
  const { settings, loadError, loadIssue, run } = useCostSettings(repository, currentUser);
  const [tab, setTab] = useState<Tab>("leche");
  // Kept after closing so the dialog does not go blank during its exit animation.
  const [editing, setEditingState] = useState<Editing | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const setEditing = (e: Editing) => {
    setEditingState(e);
    setDialogOpen(true);
  };
  const [aliasesOf, setAliasesOf] = useState<{ id: string; name: string; aliases: string[] } | null>(null);
  const [basisOf, setBasisOf] = useState<DietBasis | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const serverDiets = useServerDiets();
  const today = localToday();

  if (loadError) {
    return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</p>;
  }
  if (!settings) return <p className="text-sm text-muted-foreground" role="status">Cargando costos…</p>;

  const milk = milkRows(settings, today);
  const currentMilk = milk.find((row) => row.current) ?? null;
  const dialog = editing ? dialogProps(editing) : null;

  function dialogProps(e: Editing): Omit<ComponentProps<typeof PriceChangeDialog>, "open" | "onOpenChange" | "today"> {
    switch (e.kind) {
      case "milk":
        return {
          title: "Cambiar el precio de la leche",
          description: "Precio por litro que el tambo deja de vender por darle leche a la guachera.",
          valueLabel: "$ por litro",
          initialValue: currentMilk?.value ?? null,
          onSubmit: async (input) => {
            await run((repo, actor) => repo.changeMilkPrice(input, actor));
            setAnnouncement(`Precio de la leche guardado: ${formatMoney(input.value)} por litro.`);
          },
        };
      case "drug":
        return {
          title: `Cambiar el precio de ${e.name}`,
          description: "Precio de la presentación que se compra. El costo de cada dosis sale de dividirlo por su contenido.",
          valueLabel: "$ de la presentación",
          initialValue: e.current?.price ?? null,
          presentation: { amount: e.current?.amount ?? null, unit: e.current?.unit ?? "ml" },
          onSubmit: async ({ value, validFrom, reason, amount, unit }) => {
            const presentation = { amount: amount ?? Number.NaN, unit: unit ?? "ml", price: value };
            await run((repo, actor) => repo.changeDrugPrice({ drugId: e.id, presentation, validFrom, reason }, actor));
            setAnnouncement(`Precio de ${e.name} guardado.`);
          },
        };
      case "diet":
        return {
          title: `Cambiar el precio de ${e.name}`,
          description: e.dietId === "GENERICA"
            ? "Precio por kg de materia seca."
            : e.dietId === "GENERICA_TAL_CUAL"
              ? "Precio por kg de alimento tal cual."
              : `Precio por kg ${settings?.dietBasis === "MS" ? "de materia seca" : "de alimento tal cual"}, la base elegida para las dietas. Una dieta sin precio propio usa el genérico.`,
          valueLabel: "$ por kg",
          initialValue: e.current,
          onSubmit: async ({ value, validFrom, reason }) => {
            await run((repo, actor) => repo.changeDietPrice({ dietId: e.dietId, dietName: e.name, value, validFrom, reason }, actor));
            setAnnouncement(`Precio de ${e.name} guardado.`);
          },
        };
      case "cpi":
        return {
          title: "Cargar o corregir un mes de IPC",
          description: "Índice nacional del INDEC, nivel general, base diciembre 2016 = 100.",
          valueLabel: "Índice",
          initialValue: null,
          period: "month",
          onSubmit: async ({ value, validFrom, reason }) => {
            await run((repo, actor) => repo.setCpi({ month: validFrom, value, reason }, actor));
            setAnnouncement(`IPC de ${validFrom} guardado.`);
          },
        };
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* The admin header is hidden on phones, so the screen names itself there. */}
      <h1 className="font-serif text-xl text-foreground md:hidden">Configuración de costos</h1>
      <p className="text-sm text-muted-foreground text-pretty">
        Precios generales que se aplican a cada ternero según los días que estuvo y las dosis que recibió. Cada cambio pide un motivo y queda en el historial.
      </p>

      {loadIssue && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{loadIssue}</p>
      )}
      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

      <div role="group" aria-label="Sección de costos" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 sm:inline-flex">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`tap-target flex-auto sm:flex-none whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
              tab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "leche" && (
        <section aria-labelledby="costos-leche" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="costos-leche" className="font-serif text-lg text-foreground">Precio de la leche</h2>
              <p className="text-sm text-muted-foreground">
                Hoy: <span className="font-mono tabular-nums text-foreground">{currentMilk ? `${formatMoney(currentMilk.value)} por litro` : "Sin valor"}</span>
              </p>
            </div>
            <button type="button" className={primaryButtonClass} onClick={() => setEditing({ kind: "milk" })}>
              <Pencil size={15} aria-hidden="true" /> Cambiar precio
            </button>
          </div>
          <Panel>
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr><th className={thClass}>Vigente desde</th><th className={`${thClass} text-right`}>$ por litro</th><th className={thClass}>Fuente</th></tr>
              </thead>
              <tbody className={tbodyClass}>
                {milk.map((row) => (
                  <tr key={row.validFrom} className={trClass}>
                    <td className={titleCell}>
                      {formatDate(row.validFrom)}
                      {row.current && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">Vigente</span>}
                    </td>
                    <td data-label="$ por litro" className={`${valueCell} text-right font-mono tabular-nums`}>{formatMoney(row.value)}</td>
                    <td data-label="Fuente" className={`${blockCell} min-w-56`}><Source source={row.source} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </section>
      )}

      {tab === "medicamentos" && (
        <section aria-labelledby="costos-medicamentos" className="space-y-3">
          <div>
            <h2 id="costos-medicamentos" className="font-serif text-lg text-foreground">Medicamentos</h2>
            <p className="text-sm text-muted-foreground text-pretty">
              Las dosis aplicadas se valoran con estos precios. Los que no tienen precio usan el promedio por dosis y se marcan como estimados.
            </p>
          </div>
          <Panel>
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr><th className={thClass}>Medicamento</th><th className={thClass}>Presentación</th><th className={`${thClass} text-right`}>Por unidad</th><th className={thClass}>Fuente</th><th className={thClass}><span className="sr-only">Acciones</span></th></tr>
              </thead>
              <tbody className={tbodyClass}>
                {drugRows(settings, today).map((row) => (
                  <tr key={row.id} className={trClass}>
                    <td className={`${titleCell} min-w-40`}>
                      <span className="font-medium text-foreground">{row.name}</span>
                      {row.aliases.length > 0 && <span className="block text-xs text-muted-foreground">También: {row.aliases.join(", ")}</span>}
                    </td>
                    <td data-label="Presentación" className={`${valueCell} font-mono tabular-nums whitespace-nowrap`}>{row.current ? formatPresentation(row.current.value) : "Sin valor"}</td>
                    <td data-label="Por unidad" className={`${valueCell} text-right font-mono tabular-nums whitespace-nowrap`}>
                      {row.unitPrice === null ? <span className="text-amber-700">Usa el promedio</span> : `${formatMoney(row.unitPrice)} / ${row.unitLabel}`}
                    </td>
                    <td data-label="Fuente" className={`${blockCell} min-w-44`}>{row.current ? <Source source={row.current.source} /> : <span className="text-xs text-muted-foreground">Sin precio publicado</span>}</td>
                    <td className={`${actionsCell} whitespace-nowrap`}>
                      {/* Stacked on desktop so the five columns fit next to the side menu. */}
                      <div className="flex gap-1.5 lg:flex-col 2xl:flex-row">
                        <button type="button" className={smallButtonClass} aria-label={`Cambiar el precio de ${row.name}`}
                          onClick={() => setEditing({ kind: "drug", id: row.id, name: row.name, current: row.current?.value ?? null })}>
                          <Pencil size={13} aria-hidden="true" /> Precio
                        </button>
                        <button type="button" className={smallButtonClass} aria-label={`Editar los alias de ${row.name}`}
                          onClick={() => setAliasesOf({ id: row.id, name: row.name, aliases: row.aliases })}>
                          <Tags size={13} aria-hidden="true" /> Alias
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </section>
      )}

      {tab === "dietas" && (
        <section aria-labelledby="costos-dietas" className="space-y-3">
          <div>
            <h2 id="costos-dietas" className="font-serif text-lg text-foreground">Dietas de Recría</h2>
            <p className="text-sm text-muted-foreground text-pretty">
              Precio por kg de cada dieta. Las que no tienen precio propio usan el genérico de la base elegida.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-sm text-foreground text-pretty">
              Los kg de las dietas están en <strong>{DIET_BASIS_LABEL[settings.dietBasis].toLowerCase()}</strong>.
              <span className="block text-xs text-muted-foreground">
                {settings.dietBasis === "TAL_CUAL"
                  ? "Lo que se carga en el mixer y llega al comedero, con su humedad. Es lo habitual en un tambo."
                  : "Kg sin agua, como formula la ración el nutricionista."}
              </span>
            </p>
            <button type="button" className={smallButtonClass} onClick={() => setBasisOf(settings.dietBasis)}>
              <Pencil size={13} aria-hidden="true" /> Cambiar base
            </button>
          </div>
          {serverDiets.failed && (
            <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              No se pudo leer las dietas de Recría del servidor: por ahora solo se muestran los precios genéricos.
            </p>
          )}
          <Panel>
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr><th className={thClass}>Dieta</th><th className={`${thClass} text-right`}>kg por animal y día</th><th className={`${thClass} text-right`}>$ por kg hoy</th><th className={thClass}>Fuente</th><th className={thClass}><span className="sr-only">Acciones</span></th></tr>
              </thead>
              <tbody className={tbodyClass}>
                {dietRows(settings, serverDiets.diets, today).map((row) => (
                  <tr key={row.dietId} className={`${trClass} ${row.inUse ? "" : "text-muted-foreground"}`}>
                    <td className={`${titleCell} min-w-40 font-medium ${row.inUse ? "text-foreground" : ""}`}>
                      {row.name}
                      {!row.inUse && <span className="block text-xs font-normal">No se usa con la base elegida</span>}
                    </td>
                    <td data-label="kg por animal y día" className={`${valueCell} text-right font-mono tabular-nums ${row.kgPerAnimalPerDay === null ? "max-lg:hidden" : ""}`}>{row.kgPerAnimalPerDay ?? "—"}</td>
                    <td data-label="$ por kg hoy" className={`${valueCell} text-right font-mono tabular-nums whitespace-nowrap`}>
                      <span>
                        {row.price === null ? "Sin valor" : formatMoney(row.price)}
                        {row.usesGeneric && <span className="block text-xs text-amber-700">precio genérico</span>}
                      </span>
                    </td>
                    <td data-label="Fuente" className={`${blockCell} min-w-56 ${row.current ? "" : "max-lg:hidden"}`}>{row.current ? <Source source={row.current.source} /> : <span className="text-xs text-muted-foreground">—</span>}</td>
                    <td className={actionsCell}>
                      <button type="button" className={smallButtonClass} aria-label={`Cambiar el precio de ${row.name}`}
                        onClick={() => setEditing({ kind: "diet", dietId: row.dietId, name: row.name, current: row.current?.value ?? null })}>
                        <Pencil size={13} aria-hidden="true" /> Precio
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </section>
      )}

      {/* Three short columns fit on a phone: the IPC stays a compact table instead of 34 cards. */}
      {tab === "inflacion" && (
        <section aria-labelledby="costos-inflacion" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="costos-inflacion" className="font-serif text-lg text-foreground">Inflación (IPC)</h2>
              <p className="text-sm text-muted-foreground text-pretty">Se usa para mostrar los costos en pesos de hoy y para aproximar precios anteriores a su primera vigencia.</p>
            </div>
            <button type="button" className={primaryButtonClass} onClick={() => setEditing({ kind: "cpi" })}>
              <Pencil size={15} aria-hidden="true" /> Cargar un mes
            </button>
          </div>
          <Panel>
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr><th className={thClass}>Mes</th><th className={`${thClass} text-right`}>Índice</th><th className={`${thClass} text-right`}><span className="sm:hidden">Var. mensual</span><span className="max-sm:hidden">Variación mensual</span></th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cpiRows(settings).map((row) => (
                  <tr key={row.month}>
                    <td className="px-3 py-2.5 font-mono whitespace-nowrap">{row.month}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.value.toLocaleString("es-AR", { maximumFractionDigits: 4 })}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.monthlyPct === null ? "—" : `${row.monthlyPct.toLocaleString("es-AR")} %`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </section>
      )}

      {tab === "historial" && (
        <section aria-labelledby="costos-historial" className="space-y-3">
          <h2 id="costos-historial" className="font-serif text-lg text-foreground flex items-center gap-2">
            <History size={18} aria-hidden="true" /> Historial de cambios
          </h2>
          <ol className="space-y-2">
            {historyRows(settings).map((row) => (
              <li key={row.id} className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-foreground">{row.what}</span>
                  <span className="text-xs text-muted-foreground">{DATE_TIME.format(new Date(row.at))} · {row.actor.name}</span>
                </div>
                <p className="mt-1 font-mono text-xs tabular-nums text-foreground break-words">
                  {formatChangeValue(row.from, row.target)} → {formatChangeValue(row.to, row.target)}
                  {row.target.kind !== "dietBasis" && ` · vigente desde ${formatDate(row.validFrom)}`}
                </p>
                <p className="mt-1 text-muted-foreground break-words">{row.reason}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <PriceChangeDialog
        open={dialogOpen && dialog !== null}
        onOpenChange={setDialogOpen}
        today={today}
        title=""
        description=""
        valueLabel=""
        initialValue={null}
        onSubmit={async () => undefined}
        {...dialog}
      />
      <DietBasisDialog
        current={basisOf}
        onClose={() => setBasisOf(null)}
        onSubmit={async ({ basis, reason }) => {
          await run((repo, actor) => repo.setDietBasis({ basis, reason }, actor));
          setAnnouncement(`Base de las dietas guardada: ${DIET_BASIS_LABEL[basis].toLowerCase()}.`);
        }}
      />
      <AliasesDialog
        drug={aliasesOf}
        onClose={() => setAliasesOf(null)}
        onSubmit={async ({ aliases, reason }) => {
          if (!aliasesOf) return;
          await run((repo, actor) => repo.setDrugAliases({ drugId: aliasesOf.id, aliases, reason }, actor));
          setAnnouncement(`Alias de ${aliasesOf.name} guardados.`);
        }}
      />
    </div>
  );
}
