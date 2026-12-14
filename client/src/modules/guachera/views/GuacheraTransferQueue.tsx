import { Clock, RefreshCw, AlertTriangle, Loader2, ArrowRight, PackageOpen } from "lucide-react";
import AdmissionDialog from "../components/AdmissionDialog";
import type { UseTransferQueueReturn } from "../hooks/useTransferQueue";

interface GuacheraTransferQueueProps {
  queue: UseTransferQueueReturn;
  currentUser: { email: string; nombre: string } | null;
}

/** Age in hours/days for display only. The 12 h-or-ready-by-partero rule lives in the backend. */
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

export default function GuacheraTransferQueue({ queue, currentUser }: GuacheraTransferQueueProps) {
  const { calves, loading, error, refresh, open, dialogOpen } = queue;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="font-serif text-xl text-foreground">Listos para trasladar</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Terneros de Pre-parto con 12 h o más, o marcados como listos por el partero. La ventana la valida el servidor.
          </p>
        </div>
        <button
          onClick={() => void refresh()}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 bg-card border border-border text-muted-foreground rounded-xl text-xs font-medium hover:text-foreground hover:bg-muted transition-all disabled:opacity-50 flex-shrink-0"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Actualizar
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
          <p className="text-sm font-medium text-red-800 mb-1">No se pudo cargar la cola</p>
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
          <p className="text-sm font-medium text-foreground mb-1">No hay terneros listos para trasladar</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            Cuando un ternero de Pre-parto cumpla 12 h o el partero lo marque como listo, aparecerá acá para darle el alta en Guachera.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-serif text-base text-foreground">Cola de traslado</h3>
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {calves.length} {calves.length === 1 ? "ternero" : "terneros"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted border-b border-border">
                  {["SENASA", "Nacimiento", "Edad", "Acciones"].map((h) => (
                    <th
                      key={h}
                      className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {calves.map((calf) => (
                  <tr key={calf.id} className="hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-foreground text-sm">{calf.senasaId}</p>
                      {calf.caravana && (
                        <p className="font-mono text-xs text-muted-foreground">Caravana {calf.caravana}</p>
                      )}
                      {calf.readyByPartero && (
                        <span
                          className="inline-flex items-center mt-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded"
                          title="Marcado como listo por el partero"
                        >
                          Partero
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                      {formatLocalDateTime(calf.birthDateTime)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-foreground">
                        <Clock size={12} className="text-muted-foreground" />
                        {displayAge(calf.birthDateTime)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => void open(calf.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-semibold hover:bg-primary/20 transition-all whitespace-nowrap"
                      >
                        Dar de alta <ArrowRight size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
