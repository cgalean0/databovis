import {
  Clock,
  RefreshCw,
  AlertTriangle,
  Loader2,
  ArrowRight,
  PackageOpen,
  CalendarDays,
} from "lucide-react";
import AdmissionDialog from "../components/AdmissionDialog";
import type { UseTransferQueueReturn } from "../hooks/useTransferQueue";
import { formatAnimalId } from "../../../utils/ids";
import { Pagination, usePagination } from "../../../components/ui/Pagination";

interface GuacheraTransferQueueProps {
  queue: UseTransferQueueReturn;
  currentUser: { email: string; nombre: string } | null;
}

/** Age in hours/days for display only. Readiness is decided by the backend (partero mark). */
function displayAge(birthDateTime: string): string {
  const birth = new Date(birthDateTime).getTime();
  if (Number.isNaN(birth)) return "—";
  const totalHours = Math.floor((Date.now() - birth) / 3_600_000);
  if (totalHours < 0) return "—";
  if (totalHours < 24) return `${totalHours} h`;
  const days = Math.floor(totalHours / 24);
  const remainderHours = totalHours % 24;
  return remainderHours > 0 ? `${days} d ${remainderHours} h` : `${days} d`;
}

/** Show the backend ISO local date/time as-is; never convert to UTC. */
function formatLocalDateTime(iso: string | null): string {
  if (!iso) return "—";
  return iso.slice(0, 16).replace("T", " ");
}
function parseLocalDate(iso: string): Date {
  return new Date(iso.replace(" ", "T"));
}
function formatBirthShort(iso: string): string {
  const d = parseLocalDate(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `nac. ${dd}/${mm} ${hh}:${mi}`;
}

export default function GuacheraTransferQueue({
  queue,
  currentUser,
}: GuacheraTransferQueueProps) {
  const { calves, loading, error, refresh, open, dialogOpen } = queue;
  // One page of the queue at a time (spec 023 S6); counts keep the whole queue.
  const queuePage = usePagination(calves);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-0.5">
            <h3 className="font-serif text-[26px] md:text-xl leading-tight text-foreground">
              Listos para trasladar
            </h3>
            {calves.length > 0 && (
              <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#1f5d42] px-2 font-mono text-xs font-bold text-white tabular-nums md:hidden">
                {calves.length}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1 md:mt-0.5">
            Terneros listos para ingresar hoy
          </p>
        </div>

        {/* Refresh: circular icon on mobile, labeled button on desktop */}
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          aria-label="Actualizar"
          className="flex h-10 w-10 md:h-auto md:w-auto items-center justify-center gap-1.5 md:px-3 md:py-2 bg-card border border-border text-muted-foreground rounded-full md:rounded-xl text-xs font-medium hover:text-foreground hover:bg-muted transition-all disabled:opacity-50 shrink-0"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          <span className="hidden md:inline">Actualizar</span>
        </button>
      </div>

      {loading && calves.length === 0 ? (
        <div className="bg-card border border-border rounded-xl py-16 flex flex-col items-center text-muted-foreground gap-3">
          <Loader2 size={26} className="animate-spin" />
          <p className="text-sm">Cargando cola de traslado…</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-8 text-center">
          <AlertTriangle size={26} className="mx-auto text-red-500 mb-3" />
          <p className="text-sm font-medium text-red-800 mb-1">
            No se pudo cargar la cola
          </p>
          <p className="text-sm text-red-700 mb-4">{error}</p>
          <button
            onClick={() => void refresh()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-all"
          >
            <RefreshCw size={14} /> Reintentar
          </button>
        </div>
      ) : calves.length === 0 ? (
        <div className="bg-card border border-border rounded-xl py-16 flex flex-col items-center text-center px-4">
          <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mb-4">
            <PackageOpen size={24} className="text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">
            No hay terneros listos para trasladar
          </p>
          <p className="text-sm text-muted-foreground max-w-sm">
            Cuando el partero marque un ternero de Pre-parto como listo,
            aparecerá acá para darle el alta en Guachera.
          </p>
        </div>
      ) : (
        <>
          {/* ── Mobile Cards ── */}
          <div className="flex flex-col gap-3 md:hidden">
            {queuePage.items.map((calf) => {
              const isHembra = calf.sex === "H";
              return (
                <article
                  key={calf.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-sm"
                >
                  <div className="min-w-0 items-start flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        Caravana
                      </span>
                      <span className="font-mono text-[24px] font-extrabold leading-none tracking-tight text-foreground tabular-nums">
                        {calf.caravana
                          ? formatAnimalId(calf.caravana)
                          : formatAnimalId(calf.senasaId)}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                        isHembra
                          ? "bg-pink-100 text-pink-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {isHembra ? "Hembra" : "Macho"}
                    </span>
                    <p className="mt-1 truncate font-mono text-[12px] text-muted-foreground">
                      Btn {calf.senasaId || "—"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void open(calf.id)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-[#243d1b] px-2 py-3.5 text-[14px] font-bold text-[#f7f4ec] transition-colors hover:bg-[#2d4c22] active:scale-[0.99]"
                  >
                    <span>Alta</span>
                    <ArrowRight size={15} className="stroke-[2.25]" />
                  </button>
                </article>
              );
            })}
          </div>

          {/* ── Tablet & Desktop Table ── */}
          <div className="hidden md:block bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 lg:px-5 py-3.5 lg:py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-serif text-base text-foreground">
                Cola de traslado
              </h3>
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground tabular-nums">
                {calves.length} {calves.length === 1 ? "ternero" : "terneros"}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="text-left px-2.5 lg:px-4 py-2.5 lg:py-3 font-mono text-[11px] lg:text-xs font-semibold text-muted-foreground uppercase tracking-wider lg:tracking-widest whitespace-nowrap">
                      Caravana
                    </th>
                    <th className="text-left px-2 lg:px-4 py-2.5 lg:py-3 font-mono text-[11px] lg:text-xs font-semibold text-muted-foreground uppercase tracking-wider lg:tracking-widest whitespace-nowrap">
                      Nacimiento
                    </th>
                    <th className="text-left px-2 lg:px-4 py-2.5 lg:py-3 font-mono text-[11px] lg:text-xs font-semibold text-muted-foreground uppercase tracking-wider lg:tracking-widest whitespace-nowrap">
                      Sexo
                    </th>
                    <th className="text-left px-2 lg:px-4 py-2.5 lg:py-3 font-mono text-[11px] lg:text-xs font-semibold text-muted-foreground uppercase tracking-wider lg:tracking-widest whitespace-nowrap">
                      Edad
                    </th>
                    <th className="text-right px-2.5 lg:px-4 py-2.5 lg:py-3 font-mono text-[11px] lg:text-xs font-semibold text-muted-foreground uppercase tracking-wider lg:tracking-widest whitespace-nowrap">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {queuePage.items.map((calf) => (
                    <tr
                      key={calf.id}
                      className="hover:bg-muted/50 transition-colors"
                    >
                      <td className="px-2.5 lg:px-4 py-2.5 lg:py-3 min-w-0">
                        {calf.caravana && (
                          <p className="font-mono font-bold text-sm text-foreground tabular-nums">
                            {formatAnimalId(calf.caravana)}
                          </p>
                        )}
                        <p className="font-mono text-muted-foreground text-[11px] lg:text-xs truncate max-w-[130px] lg:max-w-none">
                          Btn {calf.senasaId || "—"}
                        </p>
                      </td>

                      <td className="px-2 lg:px-4 py-2.5 lg:py-3 text-muted-foreground text-xs font-mono tabular-nums whitespace-nowrap">
                        <span className="lg:hidden">
                          {formatBirthShort(calf.birthDateTime).replace(
                            "nac. ",
                            "",
                          )}
                        </span>
                        <span className="hidden lg:inline">
                          {formatLocalDateTime(calf.birthDateTime)}
                        </span>
                      </td>

                      <td className="px-2 lg:px-4 py-2.5 lg:py-3 text-xs whitespace-nowrap">
                        <span
                          className={`rounded-full px-2 lg:px-2.5 py-0.5 text-[11px] lg:text-[12px] font-bold ${
                            calf.sex === "H"
                              ? "bg-pink-100 text-pink-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {calf.sex === "H" ? "Hembra" : "Macho"}
                        </span>
                      </td>

                      <td className="px-2 lg:px-4 py-2.5 lg:py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-foreground tabular-nums">
                          <Clock
                            size={12}
                            className="text-muted-foreground shrink-0"
                          />
                          {displayAge(calf.birthDateTime)}
                        </span>
                      </td>

                      <td className="px-2.5 lg:px-4 py-2.5 lg:py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void open(calf.id)}
                          className="inline-flex items-center gap-1 px-2.5 lg:px-3 py-1.5 rounded-xl lg:rounded-lg text-xs font-semibold transition-all bg-[#243d1b] text-[#f7f4ec] hover:bg-[#2d4c22] lg:bg-primary/10 lg:text-primary lg:hover:bg-primary/20"
                        >
                          <span>Alta</span>
                          <span className="hidden lg:inline">de alta</span>
                          <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={queuePage} onPageChange={queuePage.setPage} label="terneros por ingresar" />
        </>
      )}

      {dialogOpen && (
        <AdmissionDialog
          summary={queue.activeSummary}
          detail={queue.detail}
          detailLoading={queue.detailLoading}
          detailError={queue.detailError}
          submitting={queue.submitting}
          submitError={queue.submitError}
          performedBy={currentUser?.email ?? ""}
          onClose={queue.close}
          onAdmit={(id, body) => void queue.admit(id, body)}
        />
      )}
    </div>
  );
}
