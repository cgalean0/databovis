import { useEffect, useMemo, useState } from "react";
import { ClipboardList, FileDown, FileText, Save, Scale, Trash2 } from "lucide-react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { balanceToCsv, countsToSave, openBalanceOf } from "../domain/balances";
import { PharmacyError } from "../domain/rules";
import type { Balance } from "../domain/types";
import { downloadText } from "../utils/download";
import { formatDateTime } from "../utils/format";
import {
  ConfirmDialog,
  dangerButtonClass,
  EmptyState,
  ErrorText,
  FieldErrorProvider,
  FieldErrorSlot,
  parseIntInput,
  primaryButtonClass,
  SearchInput,
  secondaryButtonClass,
  sizedInputClass,
  useSubmit,
} from "./common";

export function downloadBalanceCsv(balance: Balance): void {
  downloadText(balanceToCsv(balance), `${balance.number}-balance.csv`, "text/csv;charset=utf-8");
}

export function balancePeriodLabel(balance: Balance): string {
  const to = balance.closedAt ? formatDateTime(balance.closedAt) : "hoy";
  return balance.periodFrom ? `Del ${formatDateTime(balance.periodFrom)} al ${to}` : `Desde el inicio hasta el ${to}`;
}

interface BalancesSectionProps {
  onOpenReport: (balance: Balance) => void;
}

export default function BalancesSection({ onOpenReport }: BalancesSectionProps) {
  const { state, run, announce } = usePharmacy();
  const start = useSubmit();
  const open = state ? openBalanceOf(state) : undefined;
  const closed = useMemo(() => (state?.balances ?? []).filter((b) => b.status === "CERRADO").reverse(), [state]);

  const startBalance = async () => {
    const balance = await start.submit(() => run((repo, actor) => repo.openBalance(actor)));
    if (balance) announce(`Balance ${balance.number} iniciado con ${balance.lines.length} productos.`);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {open ? (
        <CountSheet key={open.id} balance={open} onClosed={onOpenReport} />
      ) : (
        <section className="bg-card border border-border rounded-xl p-4 sm:p-5 space-y-3">
          <h2 className="font-semibold text-sm text-foreground text-balance">Nuevo balance</h2>
          <p className="text-sm text-muted-foreground">
            Contá el stock físico de cada producto. Al cerrar, el stock del sistema se ajusta a lo contado y queda el
            resumen del período: ingresos, egresos, ajustes y diferencias.
          </p>
          <ErrorText message={start.error} />
          <button type="button" className={primaryButtonClass} disabled={start.busy} onClick={startBalance}>
            <Scale size={16} aria-hidden="true" /> {start.busy ? "Iniciando…" : "Iniciar balance"}
          </button>
        </section>
      )}

      <section aria-labelledby="balances-closed" className="space-y-3">
        <h2 id="balances-closed" className="font-semibold text-sm text-foreground text-balance">
          Balances cerrados
        </h2>
        {closed.length === 0 ? (
          <EmptyState>Todavía no se cerró ningún balance.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {closed.map((b) => {
              const differences = b.lines.filter((l) => l.summary && l.summary.difference !== 0).length;
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-3 bg-card border border-border rounded-xl px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm font-bold text-foreground" translate="no">
                      {b.number}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {balancePeriodLabel(b)} · {b.closedBy?.name}
                    </p>
                    <p className={`text-xs font-semibold ${differences ? "text-amber-700" : "text-emerald-700"}`}>
                      {differences === 0
                        ? "Sin diferencias"
                        : `${differences} ${differences === 1 ? "producto con diferencia" : "productos con diferencia"}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className={secondaryButtonClass} onClick={() => onOpenReport(b)}>
                      <FileText size={15} aria-hidden="true" /> Ver reporte
                    </button>
                    <button type="button" className={secondaryButtonClass} onClick={() => downloadBalanceCsv(b)}>
                      <FileDown size={15} aria-hidden="true" /> CSV
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

// ----------------------------------------------------------------- count sheet

function CountSheet({ balance, onClosed }: { balance: Balance; onClosed: (balance: Balance) => void }) {
  const { state, run, announce, setHasUnsavedChanges } = usePharmacy();
  const { busy, error, errorField, submit } = useSubmit();
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(balance.lines.map((l) => [l.productId, l.counted === null ? "" : String(l.counted)])),
  );
  // What this tab saw when it loaded (or last saved): only lines changed since then are sent (finding 019-01).
  const [baseline, setBaseline] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(balance.lines.map((l) => [l.productId, l.counted])),
  );
  const [dirty, setDirty] = useState(false);
  // Lets the dashboard and the browser warn before leaving with unsaved counts.
  useEffect(() => {
    setHasUnsavedChanges(dirty);
    return () => setHasUnsavedChanges(false);
  }, [dirty, setHasUnsavedChanges]);
  const [query, setQuery] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);
  const [confirming, setConfirming] = useState<"close" | "discard" | null>(null);

  const stockOf = (productId: string) => state?.products.find((p) => p.id === productId)?.stock ?? 0;
  const countedOf = (productId: string): number | null => (draft[productId].trim() === "" ? null : parseIntInput(draft[productId]));
  const pending = balance.lines.filter((l) => draft[l.productId].trim() === "").length;
  const differences = balance.lines.filter((l) => {
    const counted = countedOf(l.productId);
    return counted !== null && counted !== stockOf(l.productId);
  }).length;

  const visible = balance.lines.filter((l) => {
    const q = query.trim().toLowerCase();
    if (q && ![l.name, l.code].some((f) => f.toLowerCase().includes(q))) return false;
    return !onlyPending || draft[l.productId].trim() === "";
  });

  const saveCounts = async () => {
    const changes = countsToSave(balance.lines, draft, baseline);
    let saved: Balance;
    try {
      saved = await run((repo, actor) => repo.saveBalanceCounts(balance.id, changes, actor));
    } catch (e) {
      // Another tab saved that line: the message shows its value; once seen, saving again keeps ours.
      const field = e instanceof PharmacyError ? e.field : undefined;
      const productId = field?.startsWith("count.") ? field.slice("count.".length) : null;
      const stored = productId ? openBalanceOf(state)?.lines.find((l) => l.productId === productId) : undefined;
      if (productId && stored) setBaseline((current) => ({ ...current, [productId]: stored.counted }));
      throw e;
    }
    // The baseline moves to what is stored now, and lines this tab did not touch show it too,
    // so the user never overwrites a count from another tab without having seen it.
    const sent = new Set(changes.map((c) => c.productId));
    setBaseline(Object.fromEntries(saved.lines.map((l) => [l.productId, l.counted])));
    setDraft((current) =>
      Object.fromEntries(
        saved.lines.map((l) => [l.productId, sent.has(l.productId) ? current[l.productId] : l.counted === null ? "" : String(l.counted)]),
      ),
    );
    return saved;
  };

  const save = async () => {
    const saved = await submit(saveCounts);
    if (saved) {
      setDirty(false);
      announce(`Avance del balance ${balance.number} guardado.`);
    }
  };

  const close = async () => {
    const closed = await submit(async () => {
      await saveCounts();
      return run((repo, actor) => repo.closeBalance(balance.id, actor));
    });
    setConfirming(null);
    if (closed) {
      setDirty(false);
      announce(`Balance ${closed.number} cerrado.`);
      onClosed(closed);
    }
  };

  const discard = async () => {
    const discarded = await submit(() => run((repo, actor) => repo.discardBalance(balance.id, actor)));
    setConfirming(null);
    if (discarded) setDirty(false);
    if (discarded) announce(`Balance ${discarded.number} descartado.`);
  };

  return (
    <FieldErrorProvider field={errorField} message={error}>
    <section aria-labelledby="balance-open" className="bg-card border border-border rounded-xl">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div className="min-w-0">
          <h2 id="balance-open" className="font-semibold text-foreground text-balance">
            Balance <span translate="no">{balance.number}</span> en curso
          </h2>
          <p className="text-xs text-muted-foreground">
            Iniciado {formatDateTime(balance.openedAt)} por {balance.openedBy.name} · {balancePeriodLabel(balance)}
          </p>
        </div>
        <p className="text-sm" aria-live="polite">
          <span className="font-mono font-bold tabular-nums">{balance.lines.length - pending}</span>
          <span className="text-muted-foreground"> de {balance.lines.length} contados</span>
          {differences > 0 && <span className="ml-2 font-semibold text-amber-700">· {differences} con diferencia</span>}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 p-4 sm:px-5">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar producto o código…" />
        <label className="tap-target inline-flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" className="size-4 accent-primary" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />
          Solo sin contar
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="px-4 pb-4 sm:px-5">
          <EmptyState>{onlyPending ? "Ya contaste todos los productos." : "No hay productos que coincidan."}</EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {visible.map((line) => {
            const id = `bal-count-${line.productId}`;
            const system = stockOf(line.productId);
            const counted = countedOf(line.productId);
            const diff = counted === null || Number.isNaN(counted) ? null : counted - system;
            return (
              <li key={line.productId} className="[content-visibility:auto] [contain-intrinsic-size:auto_4.5rem] flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1 basis-48">
                  <label htmlFor={id} className="block font-medium text-foreground">
                    {line.name}
                  </label>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-mono" translate="no">
                      {line.code}
                    </span>{" "}
                    · {line.presentation} · sistema <span className="font-mono font-semibold">{system}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id={id}
                    name={id}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Ej.: 12"
                    aria-invalid={errorField === `count.${line.productId}` || undefined}
                    aria-describedby={errorField === `count.${line.productId}` ? `${id}-error` : undefined}
                    className={`${sizedInputClass} w-24 shrink-0 text-right font-mono`}
                    value={draft[line.productId]}
                    onChange={(e) => {
                      setDraft((d) => ({ ...d, [line.productId]: e.target.value }));
                      setDirty(true);
                    }}
                  />
                  <span
                    className={`w-14 text-right font-mono text-sm font-bold tabular-nums ${
                      diff === null ? "text-muted-foreground" : diff === 0 ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    <span aria-hidden="true">{diff === null ? "—" : diff > 0 ? `+${diff}` : diff}</span>
                    <span className="sr-only">{diff === null ? "Sin contar" : `Diferencia ${diff}`}</span>
                  </span>
                </div>
                <div className="basis-full empty:hidden">
                  <FieldErrorSlot name={`count.${line.productId}`} focusId={id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="space-y-3 p-4 sm:p-5">
        {!errorField?.startsWith("count.") && <ErrorText message={error} />}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${dangerButtonClass} mr-auto`} disabled={busy} onClick={() => setConfirming("discard")}>
            <Trash2 size={15} aria-hidden="true" /> Descartar
          </button>
          <button type="button" className={secondaryButtonClass} disabled={busy || !dirty} onClick={save}>
            <Save size={15} aria-hidden="true" /> {dirty ? "Guardar avance" : "Avance guardado"}
          </button>
          <button type="button" className={primaryButtonClass} disabled={busy} onClick={() => (pending > 0 ? void close() : setConfirming("close"))}>
            <ClipboardList size={15} aria-hidden="true" /> Cerrar balance
          </button>
        </div>
      </div>

      {confirming === "close" && (
        <ConfirmDialog
          title={`¿Cerrar el balance ${balance.number}?`}
          description={
            differences > 0
                ? `Se van a ajustar ${differences} ${differences === 1 ? "producto" : "productos"} para que el stock quede igual a lo contado. El balance cerrado no se puede reabrir.`
                : "Todo coincide con el sistema; no se va a ajustar stock. El balance cerrado no se puede reabrir."
          }
          confirmLabel="Cerrar balance"
          busy={busy}
          error={errorField?.startsWith("count.") ? null : error}
          onClose={() => setConfirming(null)}
          onConfirm={close}
        />
      )}
      {confirming === "discard" && (
        <ConfirmDialog
          title={`¿Descartar el balance ${balance.number}?`}
          description="Se pierde el conteo cargado. El stock no cambia."
          confirmLabel="Descartar balance"
          tone="danger"
          busy={busy}
          onClose={() => setConfirming(null)}
          onConfirm={discard}
        />
      )}
    </section>
    </FieldErrorProvider>
  );
}
