import { useMemo, useState, type ComponentProps } from "react";
import { History, Pencil, Tags } from "lucide-react";
import type { Usuario } from "../../../../types/ternero";
import AliasesDialog from "../components/AliasesDialog";
import PriceChangeDialog, { primaryButtonClass, secondaryButtonClass } from "../components/PriceChangeDialog";
import { useCostSettings } from "../hooks/useCostSettings";
import { costSettingsRepository } from "../repository";
import type { DrugPresentation, PriceSource } from "../domain/types";
import { drugRows, formatChangeValue, formatMoney, formatPresentation, historyRows, milkRows } from "./presenters";

type Tab = "leche" | "medicamentos" | "historial";
const TABS: { id: Tab; label: string }[] = [
  { id: "leche", label: "Leche" },
  { id: "medicamentos", label: "Medicamentos" },
  { id: "historial", label: "Historial" },
];

/** What the price dialog is editing. */
type Editing =
  | { kind: "milk" }
  | { kind: "drug"; id: string; name: string; current: DrugPresentation | null };

const smallButtonClass = secondaryButtonClass.replace("px-4 py-2", "px-2.5 py-1 text-xs");

const DATE = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const formatDate = (iso: string) => DATE.format(new Date(`${iso}T00:00:00`));

const thClass = "px-3 py-2 text-left text-[11px] font-mono uppercase tracking-widest text-muted-foreground";
const tdClass = "px-3 py-2.5 align-top";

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
  const [announcement, setAnnouncement] = useState("");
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
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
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
            className={`tap-target flex-1 sm:flex-none rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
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
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr><th className={thClass}>Vigente desde</th><th className={`${thClass} text-right`}>$ por litro</th><th className={thClass}>Fuente</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {milk.map((row) => (
                  <tr key={row.validFrom}>
                    <td className={tdClass}>
                      {formatDate(row.validFrom)}
                      {row.current && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">Vigente</span>}
                    </td>
                    <td className={`${tdClass} text-right font-mono tabular-nums`}>{formatMoney(row.value)}</td>
                    <td className={`${tdClass} min-w-56`}><Source source={row.source} /></td>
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
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr><th className={thClass}>Medicamento</th><th className={thClass}>Presentación</th><th className={`${thClass} text-right`}>Por unidad</th><th className={thClass}>Fuente</th><th className={thClass}><span className="sr-only">Acciones</span></th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {drugRows(settings, today).map((row) => (
                  <tr key={row.id}>
                    <td className={`${tdClass} min-w-40`}>
                      <span className="font-medium text-foreground">{row.name}</span>
                      {row.aliases.length > 0 && <span className="block text-xs text-muted-foreground">También: {row.aliases.join(", ")}</span>}
                    </td>
                    <td className={`${tdClass} font-mono tabular-nums whitespace-nowrap`}>{row.current ? formatPresentation(row.current.value) : "Sin valor"}</td>
                    <td className={`${tdClass} text-right font-mono tabular-nums whitespace-nowrap`}>
                      {row.unitPrice === null ? <span className="text-amber-700">Usa el promedio</span> : `${formatMoney(row.unitPrice)} / ${row.unitLabel}`}
                    </td>
                    <td className={`${tdClass} min-w-56`}>{row.current ? <Source source={row.current.source} /> : <span className="text-xs text-muted-foreground">Sin precio publicado</span>}</td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      <div className="flex gap-1.5">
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
                  {formatChangeValue(row.from, row.target)} → {formatChangeValue(row.to, row.target)} · vigente desde {formatDate(row.validFrom)}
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
