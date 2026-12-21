import {
  Plus,
  Wifi,
  WifiOff,
  Calendar,
  Weight,
  CheckCircle,
  AlertTriangle,
  ChevronDown,
  Pencil,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../app/components/ui/dropdown-menu";
import type { Ternero, Usuario } from "../../../types";
import { fmtShort } from "../../../utils/dates";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { StatusPill } from "../../../components/ui/display";
import RoleSwitcher from "../../../app/components/RoleSwitcher";
import { animalNumber, animalNumberKind, formatAnimalId, isBackendId } from "../../../utils/ids";
import AnimalNumber from "../../../components/ui/AnimalNumber";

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
  /** Feature 025: opens the calf's own screen (tapping the card). */
  onOpenCalf: (t: Ternero) => void;
  /** Feature 025: opens the edit form of a calf still in preparto. */
  onEditCalf: (t: Ternero) => void;
  /** A problem with the last action (e.g. the record could not be loaded). */
  notice?: string | null;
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
  onOpenCalf,
  onEditCalf,
  notice,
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
        <div className="max-w-lg md:max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-primary-foreground/50 uppercase">
              Partero
            </p>
            <h1 className="font-serif font-bold text-lg text-primary-foreground leading-tight">
              {currentUser?.nombre}
            </h1>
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

      <main className="w-full max-w-lg md:max-w-3xl mx-auto p-4 pb-8 space-y-5">
        {notice ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {notice}
          </p>
        ) : null}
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
            <p className="font-mono text-[38px] leading-tight font-bold text-foreground">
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
            <p className="font-mono text-[38px] leading-tight font-bold text-foreground">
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
          <div className="grid gap-3 md:grid-cols-2">
            {pg.items.map((t) => {
              const isPending = pendingTerneros.some((p) => p.id === t.id);
              const canRegisterDeath =
                t.estadoPreparto === "EN_PREPARTO" &&
                !isPending &&
                isBackendId(t.id);
              // Editable while the calf is still in preparto (marked LISTO included).
              const canEdit =
                (t.estadoPreparto === "EN_PREPARTO" || t.estadoPreparto === "LISTO") &&
                !isPending &&
                isBackendId(t.id);
              return (
                <div
                  key={t.id}
                  className={`border rounded-xl p-4 transition-all ${isPending ? "bg-amber-50/60 border-amber-300 border-dashed" : "bg-card border-border hover:border-primary/30"}`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenCalf(t)}
                    disabled={isPending || !isBackendId(t.id)}
                    aria-label={`Ver ficha del ternero ${animalNumber(t)}`}
                    className="-m-2 block w-[calc(100%+1rem)] rounded-lg p-2 text-left touch-manipulation hover:bg-muted/40 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-ring"
                  >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-medium uppercase tracking-widest text-muted-foreground">
                        {animalNumberKind(t)}
                      </p>
                      {t.caravana?.trim() ? (
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Btn: {formatAnimalId(t.senasaId)}
                        </p>
                      ) : null}
                      {/* The area is not shown: everyone here knows the calf is in preparto. */}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {isPending && (
                          <span className="flex items-center gap-1 font-mono text-[11px] font-semibold tracking-widest text-amber-700 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded uppercase">
                            <WifiOff size={9} /> Local
                          </span>
                        )}
                        {t.estadoPreparto !== "EN_PREPARTO" && (
                          <StatusPill estado={t.estadoPreparto} />
                        )}
                      </div>
                    </div>
                    <AnimalNumber animal={t} />
                  </div>
                  <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground font-mono">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <Calendar size={15} /> {fmtShort(t.fechaNacimiento)}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${
                        t.sexo === "H"
                          ? "bg-pink-100 text-pink-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {t.sexo === "H" ? "Hembra" : "Macho"}
                    </span>
                  </div>
                  </button>
                  <div className="mt-3 flex items-stretch gap-2 pt-3 border-t border-border empty:hidden">
                    {t.estadoPreparto !== "LISTO" &&
                      t.estadoPreparto !== "INGRESADO" && (
                        <button
                          onClick={() => onMarkAsListo(t.id)}
                          className="flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-100 px-2 text-[16px] font-medium text-emerald-700 touch-manipulation hover:bg-emerald-200 transition-all"
                        >
                          <CheckCircle size={18} /> Marcar LISTO
                        </button>
                      )}
                    {(canEdit || canRegisterDeath) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-2 text-[16px] font-medium text-foreground touch-manipulation hover:bg-muted transition-all"
                          >
                            Acciones <ChevronDown size={18} aria-hidden="true" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-52">
                          {canEdit && (
                            <DropdownMenuItem className="min-h-11 text-base" onSelect={() => onEditCalf(t)}>
                              <Pencil size={18} /> Editar información
                            </DropdownMenuItem>
                          )}
                          {canRegisterDeath && (
                            <DropdownMenuItem
                              className="min-h-11 text-base text-red-700 focus:text-red-800"
                              onSelect={() => onRequestDeath(t)}
                            >
                              <AlertTriangle size={18} /> Registrar muerte
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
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
