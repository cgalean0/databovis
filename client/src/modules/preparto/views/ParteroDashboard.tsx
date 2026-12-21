import {
  Plus,
  Wifi,
  WifiOff,
  Calendar,
  Weight,
  Eye,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import type { Ternero, Usuario } from "../../../types";
import { fmtShort } from "../../../utils/dates";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { StatusPill } from "../../../components/ui/display";
import RoleSwitcher from "../../../app/components/RoleSwitcher";
import { isBackendId } from "../../../utils/ids";
import { formatAnimalId } from "../../../utils/ids";

interface ParteroDashboardProps {
  currentUser: Usuario | null;
  mine: Ternero[];
  pendingTerneros: Ternero[];
  offline: boolean;
  syncing: boolean;
  onToggleOffline: () => void;
  onSwitchUser: (email: string) => void;
  onMarkAsListo: (id: string) => void;
  onNewTernero: () => void;
  onRequestDeath: (t: Ternero) => void;
}

export default function ParteroDashboard({
  currentUser,
  mine,
  pendingTerneros,
  offline,
  syncing,
  onToggleOffline,
  onSwitchUser,
  onMarkAsListo,
  onNewTernero,
  onRequestDeath,
}: ParteroDashboardProps) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const pg = usePagination(mine);
  const todayCount = mine.filter((t) =>
    t.fechaCreacion.startsWith(todayStr),
  ).length;
  return (
    <div className="min-h-screen bg-background font-sans flex flex-col">
      <RoleSwitcher onChange={onSwitchUser} />
      <header className="bg-primary sticky top-0 z-10 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-primary-foreground/50 uppercase">
              Partero
            </p>
            <h1 className="font-serif font-bold text-lg text-primary-foreground leading-tight">
              {currentUser?.nombre}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleOffline}
              disabled={syncing}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-mono font-semibold transition-all border disabled:opacity-70 ${offline ? "bg-amber-500/20 text-amber-300 border-amber-500/30" : syncing ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" : "bg-primary-foreground/8 text-primary-foreground/60 border-primary-foreground/15 hover:bg-primary-foreground/15"}`}
            >
              {syncing ? (
                <Wifi size={12} className="animate-pulse" />
              ) : offline ? (
                <WifiOff size={12} />
              ) : (
                <Wifi size={12} />
              )}
              {syncing ? "SINCRONIZANDO..." : offline ? "OFFLINE" : "ONLINE"}
            </button>
          </div>
        </div>
      </header>

      {(offline || syncing) && (
        <div
          className={`border-b px-4 py-2.5 transition-colors ${syncing ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}
        >
          <p
            className={`max-w-lg mx-auto text-sm font-medium text-center ${syncing ? "text-emerald-800" : "text-amber-800"}`}
          >
            {syncing
              ? `Sincronizando ${pendingTerneros.length} registro${pendingTerneros.length !== 1 ? "s" : ""} con el servidor...`
              : `Modo sin conexión — ${pendingTerneros.length} registro${pendingTerneros.length !== 1 ? "s" : ""} pendiente${pendingTerneros.length !== 1 ? "s" : ""} de sincronizar`}
          </p>
        </div>
      )}

      <main className="max-w-lg mx-auto p-4 pb-8 space-y-5">
        <button
          onClick={onNewTernero}
          className="w-full bg-primary text-primary-foreground rounded-2xl p-6 flex items-center justify-between hover:bg-primary/90 active:scale-[0.99] transition-all shadow-md"
        >
          <div className="text-left">
            <p className="font-mono text-xs tracking-[0.2em] uppercase text-primary-foreground/50 mb-1">
              Acción principal
            </p>
            <p className="font-serif text-2xl font-bold">Nuevo Ternero</p>
          </div>
          <div className="w-14 h-14 bg-primary-foreground/10 rounded-xl flex items-center justify-center">
            <Plus size={28} />
          </div>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card border border-border rounded-xl p-4">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">
              Hoy
            </p>
            <p className="font-serif text-4xl font-bold text-foreground">
              {todayCount}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              terneros registrados
            </p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">
              Total
            </p>
            <p className="font-serif text-4xl font-bold text-foreground">
              {mine.length}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              en el sistema
            </p>
          </div>
        </div>

        <div>
          <h2 className="font-serif text-lg font-bold text-foreground mb-3">
            Mis Registros
          </h2>
          <div className="space-y-2">
            {pg.items.map((t) => {
              const isPending = pendingTerneros.some((p) => p.id === t.id);
              const canRegisterDeath =
                t.estadoPreparto === "EN_PREPARTO" &&
                !isPending &&
                isBackendId(t.id);
              return (
                <div
                  key={t.id}
                  className={`border rounded-xl p-4 transition-all ${isPending ? "bg-amber-50/60 border-amber-300 border-dashed" : "bg-card border-border hover:border-primary/30"}`}
                >
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      {t.caravana && t.senasaId && (
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs font-mono text-muted-foreground">
                            Caravana
                          </span>
                          <span className="font-mono font-bold text-foreground whitespace-nowrap text-[clamp(1.5rem,7vw,2rem)]">
                               {formatAnimalId(t.caravana)}
                          </span>
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground">
                        Btn: {t.senasaId ?? "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isPending && (
                        <span className="flex items-center gap-1 font-mono text-[11px] font-semibold tracking-widest text-amber-700 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded uppercase">
                          <WifiOff size={9} /> Local
                        </span>
                      )}
                      <StatusPill estado={t.estadoPreparto} />
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground font-mono mb-3">
                    <span className="flex items-center gap-1">
                      <Calendar size={11} /> {fmtShort(t.fechaNacimiento)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Weight size={11} /> {t.peso} kg
                    </span>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        t.sexo === "H"
                          ? "bg-pink-100 text-pink-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {t.sexo === "H" ? "Hembra" : "Macho"}
                    </span>                  </div>
                  <div className="flex justify-center items-center gap-2 pt-2 border-t border-border">
                    {t.estadoPreparto !== "LISTO" &&
                      t.estadoPreparto !== "INGRESADO" && (
                        <button
                          onClick={() => onMarkAsListo(t.id)}
                          className="tap-target gap-1 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200 transition-all"
                        >
                          <CheckCircle size={11} /> Marcar LISTO
                        </button>
                      )}
                    {canRegisterDeath && (
                      <button
                        onClick={() => onRequestDeath(t)}
                        className="tap-target gap-1 px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100 transition-all"
                      >
                        <AlertTriangle size={11} /> Registrar muerte
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination page={pg} onPageChange={pg.setPage} label="registros" />
        </div>
      </main>
    </div>
  );
}
