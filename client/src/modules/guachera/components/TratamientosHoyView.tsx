import { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Check } from "lucide-react";

type FilterTab = "pendientes" | "hechos" | "todos";

interface TreatmentRow {
  id: string;
  drug: string;
  detail: string;
  done: boolean;
}

interface SlotGroup {
  id: string;
  time: string;
  statusLabel: string;
  statusTone: "overdue" | "upcoming";
  caravana: string;
  sex: "Hembra" | "Macho";
  diagnosis: string;
  rows: TreatmentRow[];
}

const INITIAL_GROUPS: SlotGroup[] = [
  {
    id: "slot-0800",
    time: "08:00",
    statusLabel: "Atrasado · hace 3 h",
    statusTone: "overdue",
    caravana: "0444",
    sex: "Hembra",
    diagnosis: "Fiebre",
    rows: [
      {
        id: "t-1",
        drug: "Flunixin meglumina",
        detail: "2 ml / 45 kg · IM · c/24h",
        done: false,
      },
    ],
  },
  {
    id: "slot-1200",
    time: "12:00",
    statusLabel: "En 48 min",
    statusTone: "upcoming",
    caravana: "0555",
    sex: "Macho",
    diagnosis: "Neumonia",
    rows: [
      {
        id: "t-2",
        drug: "Bromhexina",
        detail: "3 ml · IM · c/24h",
        done: false,
      },
      {
        id: "t-3",
        drug: "Flunixin meglumina",
        detail: "2 ml / 45 kg · IM · c/24h",
        done: false,
      },
      {
        id: "t-4",
        drug: "Florfenicol 30%",
        detail: "Dosis según protocolo",
        done: false,
      },
    ],
  },
];

interface TratamientosHoyViewProps {
  onBack: () => void;
}

export function TratamientosHoyView({ onBack }: TratamientosHoyViewProps) {
  const [filter, setFilter] = useState<FilterTab>("pendientes");
  const [groups, setGroups] = useState<SlotGroup[]>(INITIAL_GROUPS);
  // Mock base para que el resumen coincida con 1 hecho previo + los toggles locales
  const baseDoneCount = 1;
  const baseTotalCount = 7;

  const stats = useMemo(() => {
    const localRows = groups.flatMap((g) => g.rows);
    const localDone = localRows.filter((r) => r.done).length;
    const localPending = localRows.length - localDone;

    const appliedCount = Math.min(baseTotalCount, baseDoneCount + localDone);
    const pendingCount = Math.max(0, baseTotalCount - appliedCount);
    const overduePending = groups
      .filter((g) => g.statusTone === "overdue")
      .reduce((acc, g) => acc + g.rows.filter((r) => !r.done).length, 0);

    return {
      pendingCount,
      overdueCount: overduePending,
      appliedCount,
      totalCount: baseTotalCount,
      localPending,
    };
  }, [groups]);

  const toggleRow = (groupId: string, rowId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              rows: g.rows.map((r) =>
                r.id === rowId ? { ...r, done: !r.done } : r,
              ),
            },
      ),
    );
  };

  const markGroupDone = (groupId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id !== groupId
          ? g
          : { ...g, rows: g.rows.map((r) => ({ ...r, done: true })) },
      ),
    );
  };

  const progressPct =
    stats.totalCount > 0
      ? Math.min(100, (stats.appliedCount / stats.totalCount) * 100)
      : 0;

  const visibleGroups = groups
    .map((g) => ({
      ...g,
      rows: g.rows.filter((r) => {
        if (filter === "pendientes") return !r.done;
        if (filter === "hechos") return r.done;
        return true;
      }),
    }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="mx-auto max-w-xl space-y-4 pb-[calc(var(--vet-bottom-nav-height,60px)+env(safe-area-inset-bottom,0px)+16px)] lg:pb-0">
      {/* Header */}
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver a vista general"
          className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dfd8c7] bg-[#fbf8f1] text-[#243817] hover:bg-[#efe9d8]"
        >
          <ArrowLeft size={17} />
        </button>
        <div className="min-w-0">
          <h1 className="font-serif text-[32px] font-bold leading-none text-[#1e1b15]">
            Tratamientos de hoy
          </h1>
          <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#7a7363]">
            Vie 18 dic · Todos los animales
          </p>
        </div>
      </div>

      {/* Hero summary */}
      <div className="rounded-[22px] bg-[#243817] p-5 text-[#f4f1e6]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-serif text-[44px] font-bold leading-none text-[#f7f4eb] tabular-nums">
              {stats.pendingCount}
            </span>
            <span className="text-[19px] font-medium text-[#e3e5d8]">
              {stats.pendingCount === 1 ? "pendiente" : "pendientes"}
            </span>
          </div>

          {stats.overdueCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f2d6d0] px-3 py-1 font-mono text-xs font-bold text-[#9e2a22] tabular-nums">
              <AlertTriangle size={13} strokeWidth={2.2} />
              {stats.overdueCount}{" "}
              {stats.overdueCount === 1 ? "atrasado" : "atrasados"}
            </span>
          )}
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#3a4f29]">
          <div
            className="h-full rounded-full bg-[#d8c47a] transition-[width] duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <p className="mt-3 text-sm text-[#c8ceb8] tabular-nums">
          {stats.appliedCount} de {stats.totalCount} aplicados
        </p>
      </div>

      {/* Filter tabs */}
      <div
        role="tablist"
        className="grid grid-cols-3 rounded-2xl bg-[#e7e2d3] p-1"
      >
        {(
          [
            ["pendientes", `Pendientes (${stats.pendingCount})`],
            ["hechos", `Hechos (${stats.appliedCount})`],
            ["todos", `Todos (${stats.totalCount})`],
          ] as const
        ).map(([id, label]) => {
          const active = filter === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(id)}
              className={`rounded-xl px-2 py-2.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#243817] text-[#f7f4eb]"
                  : "text-[#5e584a] hover:text-[#1e1b15]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Groups */}
      {visibleGroups.length === 0 ? (
        <div className="rounded-2xl border border-[#dfd8c7] bg-[#fbf8f1] p-6 text-center text-sm text-[#6f695b]">
          No hay tratamientos en este filtro.
        </div>
      ) : (
        <div className="space-y-5">
          {visibleGroups.map((group) => {
            const pendingInGroup = group.rows.filter((r) => !r.done).length;
            return (
              <section key={group.id} className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-xs font-bold tabular-nums ${
                      group.statusTone === "overdue"
                        ? "bg-[#f5d5ce] text-[#b44332]"
                        : "bg-[#f3dfb1] text-[#9b6b19]"
                    }`}
                  >
                    {group.time}
                  </span>
                  <span className="text-sm text-[#5e584a]">
                    {group.statusLabel}
                  </span>
                </div>

                <div className="rounded-[22px] border border-[#dfd8c7] bg-[#fbf8f1] p-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#ece6d7] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xl font-extrabold text-[#1e1b15] tabular-nums">
                        {group.caravana}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          group.sex === "Hembra"
                            ? "bg-[#f2d8f0] text-[#7a3573]"
                            : "bg-[#d7e6fa] text-[#29599c]"
                        }`}
                      >
                        {group.sex}
                      </span>
                    </div>
                    <span className="rounded-md bg-[#eae5d7] px-2.5 py-1 text-xs font-medium text-[#5e584a]">
                      {group.diagnosis}
                    </span>
                  </div>

                  <div className="divide-y divide-[#ece6d7]">
                    {group.rows.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => toggleRow(group.id, row.id)}
                        className="flex w-full items-center gap-3.5 py-3.5 text-left"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                            row.done
                              ? "border-[#243817] bg-[#243817] text-[#f7f4eb]"
                              : "border-[#3c5928] bg-transparent text-transparent"
                          }`}
                        >
                          <Check size={16} strokeWidth={2.5} />
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block text-[15px] font-semibold leading-snug ${
                              row.done
                                ? "text-[#8a8373] line-through"
                                : "text-[#1e1b15]"
                            }`}
                          >
                            {row.drug}
                          </span>
                          <span className="mt-0.5 block font-mono text-xs text-[#7a7363]">
                            {row.detail}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>

                  {filter === "pendientes" && pendingInGroup > 1 && (
                    <button
                      type="button"
                      onClick={() => markGroupDone(group.id)}
                      className="mt-2 w-full rounded-2xl bg-[#243817] py-3.5 text-sm font-semibold text-[#f7f4eb] transition-colors hover:bg-[#2d461d]"
                    >
                      Marcar los {pendingInGroup} aplicados
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
