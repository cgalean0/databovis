import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import type {
  ClinicalAnimalData,
  TratamientoRecord,
} from "../../../app/data/clinicalTypes.ts";
import type { Ternero } from "../../../types/ternero.ts";
import {
  buildMobileEvents,
  fmtEventDate,
  groupEventsByDay,
  type MobileEvent,
} from "../../../utils/mobileClinical.ts";
import {
  flattenTratamientos,
  formatDateRange,
  formatDoseBar,
  remainingDaysBadge,
  type TreatmentCard,
} from "../../../utils/mobileTratamientos.ts"; // tu segundo archivo
import { formatAnimalId } from "../../../utils/ids.ts";

interface TreatmentsScreenProps {
  ternero: Ternero;
  data: ClinicalAnimalData;
  today?: Date;
  onBack?: () => void;
  onEditCard?: (card: TreatmentCard) => void;
}

function describeEvent(ev: MobileEvent): {
  title: string;
  detail: string;
  author?: string;
} {
  switch (ev.kind) {
    case "tratamiento":
      return {
        title: `Tratamiento: ${ev.record.medicamento}`,
        detail: formatDoseBar({
          dosis: ev.record.dosis,
          via: ev.record.via,
          frecuencia: ev.record.frecuencia,
        }),
        author: ev.record.responsable,
      };
    case "evaluacion":
      return {
        title: `Evaluación · ${ev.record.estadoGeneral}`,
        detail: [
          `Mucosas: ${ev.record.colorMucosas}`,
          `Succión: ${ev.record.reflejoSuccion}`,
          ev.record.heces ? `Heces: ${ev.record.heces}` : null,
          ev.record.temperatura != null ? `${ev.record.temperatura} °C` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        author: ev.record.responsable,
      };
    case "vacuna":
      return {
        title: ev.record.titulo ?? `Vacuna: ${ev.record.nombre}`,
        detail: [
          ev.record.laboratorio,
          ev.record.lote ? `Lote ${ev.record.lote}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        author: ev.record.responsable,
      };
    case "pesaje":
      return {
        title: "Pesaje",
        detail: `${ev.record.peso} kg`,
        author: ev.record.responsable,
      };
    case "ingreso":
      return {
        title: "Ingreso a guachera",
        detail: `Peso inicial: ${ev.peso} kg`,
      };
  }
}

export function TratamientoScreenMobile({
  ternero,
  data,
  today = new Date(),
  onBack,
  onEditCard,
}: TreatmentsScreenProps) {
  const [activeTab, setActiveTab] = useState<"treatments" | "timeline">(
    "treatments",
  );

  const cards = useMemo(
    () => flattenTratamientos(data.tratamientos as TratamientoRecord[], today),
    [data.tratamientos, today],
  );

  const events = useMemo(
    () => buildMobileEvents(data, ternero),
    [data, ternero],
  );
  const dayGroups = useMemo(() => groupEventsByDay(events), [events]);

  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
    () =>
      new Set(
        cards
          .filter((c, i) => c.estado === "activo" && i < 2)
          .map((c) => c.key),
      ),
  );

  const toggleCard = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-[#f3efe4] font-sans text-[#221f18]  pb-[calc(var(--vet-bottom-nav-height,60px)+env(safe-area-inset-bottom,0px)+16px)] lg:pb-0">
      <div className="mx-auto max-w-md px-3.5 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[15px] font-semibold tracking-tight text-[#2b271f] hover:opacity-75"
        >
          <ChevronLeft className="h-4 w-4 stroke-[2.25]" />
          <div className="flex items-center gap-2 min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Caravana
            </p>
            <span className="font-mono text-[32px] font-extrabold leading-tight tracking-tight text-foreground">
              {ternero.caravana
                ? formatAnimalId(ternero.caravana)
                : formatAnimalId(ternero.senasaId)}
            </span>
          </div>
        </button>

        <h1 className="mt-2.5 text-[28px] font-extrabold leading-tight tracking-tight text-[#1e1b15]">
          Tratamientos
        </h1>

        <div className="mt-4 flex border-b border-[#dfd8c7]">
          <button
            type="button"
            onClick={() => setActiveTab("treatments")}
            className={`relative flex flex-1 items-center justify-center gap-2 pb-2.5 text-[14px] font-semibold ${
              activeTab === "treatments" ? "text-[#1e1b15]" : "text-[#6f695b]"
            }`}
          >
            <span>Tratamientos</span>
            <span
              className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                activeTab === "treatments"
                  ? "bg-[#1f5d42] text-white"
                  : "bg-[#e5dfd0] text-[#5e584a]"
              }`}
            >
              {cards.length}
            </span>
            {activeTab === "treatments" && (
              <span className="absolute right-0 bottom-[-1px] left-0 h-[2.5px] rounded-full bg-[#1f5d42]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("timeline")}
            className={`relative flex flex-1 items-center justify-center gap-2 pb-2.5 text-[14px] font-semibold ${
              activeTab === "timeline" ? "text-[#1e1b15]" : "text-[#6f695b]"
            }`}
          >
            <span>Linea de tiempo</span>
            <span
              className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                activeTab === "timeline"
                  ? "bg-[#1f5d42] text-white"
                  : "bg-[#e5dfd0] text-[#5e584a]"
              }`}
            >
              {events.length}
            </span>
            {activeTab === "timeline" && (
              <span className="absolute right-0 bottom-[-1px] left-0 h-[2.5px] rounded-full bg-[#1f5d42]" />
            )}
          </button>
        </div>

        {activeTab === "treatments" ? (
          <div className="mt-4 flex flex-col gap-3.5">
            {cards.map((card) => {
              const expanded = expandedKeys.has(card.key);
              if (!expanded) {
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => toggleCard(card.key)}
                    className="flex w-full items-center justify-between rounded-2xl border border-[#dfd8c7] bg-[#fbf8f1] px-4 py-3.5 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="truncate text-[16px] font-bold text-[#1e1b15]">
                        {card.medicamento}
                      </span>
                      {card.patologia && (
                        <span className="shrink-0 rounded-full bg-[#dce8fb] px-2.5 py-0.5 text-[11px] font-bold text-[#2b5ea8]">
                          {card.patologia}
                        </span>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#5e584a]" />
                  </button>
                );
              }

              const doseBar = formatDoseBar(card);
              return (
                <article
                  key={card.key}
                  className="rounded-2xl border border-[#dfd8c7] bg-[#fbf8f1] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => toggleCard(card.key)}
                        className="text-left text-[18px] font-bold text-[#1e1b15]"
                      >
                        {card.medicamento}
                      </button>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {card.patologia && (
                          <span className="rounded-full bg-[#dce8fb] px-2.5 py-0.5 text-[11px] font-bold text-[#2b5ea8]">
                            {card.patologia}
                          </span>
                        )}
                        {card.prioridad && (
                          <span className="rounded-full bg-[#e8e3d5] px-2.5 py-0.5 text-[11px] font-bold text-[#5a5446]">
                            {card.prioridad}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditCard?.(card)}
                      aria-label={`Editar ${card.medicamento}`}
                      className="rounded-lg p-1.5 text-[#5e584a] hover:bg-[#ece6d7]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>

                  {doseBar && (
                    <div className="mt-3.5 rounded-xl bg-[#1e1b15] px-4 py-3 font-mono text-[15px] text-[#f7f4ec]">
                      {doseBar}
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold">
                      {formatDateRange(card.fechaInicio, card.fechaFin)}
                    </p>
                    <span className="rounded-full bg-[#f5e3be] px-2.5 py-0.5 text-[11px] font-bold text-[#8a5d14]">
                      {card.estado === "activo"
                        ? remainingDaysBadge(card.fechaFin, today)
                        : (card.resultado ?? "Finalizado")}
                    </span>
                  </div>

                  {card.motivo && (
                    <p className="mt-3 text-[13px] italic text-[#4f493e]">
                      {card.motivo}
                    </p>
                  )}
                  <p className="mt-3 text-[12px] text-[#5e584a]">
                    Responsable:{" "}
                    <span className="font-bold text-[#1e1b15]">
                      {card.responsable}
                    </span>
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            {dayGroups.map((group) => (
              <section key={group.key}>
                <h2 className="mb-2 text-[12px] font-bold uppercase tracking-wide text-[#6f695b]">
                  {group.label}
                </h2>
                <div className="flex flex-col gap-2.5">
                  {group.events.map((ev) => {
                    const info = describeEvent(ev);
                    return (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-[#dfd8c7] bg-[#fbf8f1] p-3.5"
                      >
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-bold text-[#1e1b15]">
                            {info.title}
                          </span>
                          <span className="text-[#6f695b]">
                            {fmtEventDate(ev.fecha)}
                          </span>
                        </div>
                        {info.detail && (
                          <p className="mt-1 text-[13px] text-[#4f493e]">
                            {info.detail}
                          </p>
                        )}
                        {info.author && (
                          <p className="mt-1.5 text-[11px] text-[#5e584a]">
                            {info.author}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
