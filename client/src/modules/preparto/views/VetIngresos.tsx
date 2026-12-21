import { animalNumber, formatAnimalId } from "../../../utils/ids";
import { Clock, CheckCircle, AlertTriangle, Home, Eye } from "lucide-react";
import type { Ternero } from "../../../types";
import { fmtShort } from "../../../utils/dates";
import { Pagination, usePagination } from "../../../components/ui/Pagination";
import { StatusPill, EstadoText } from "../../../components/ui/display";

interface VetIngresosProps {
  listos: Ternero[];
  enRevision: Ternero[];
  noListos: Ternero[];
  ingresados: Ternero[];
  serverTernerosCount: number;
  onViewDetail: (t: Ternero) => void;
  /** Admission belongs to the Guachera panel (R-08); omit to hide the action. */
  onVetAction?: (id: string, action: "INGRESADO") => void;
}

export default function VetIngresos({
  listos,
  enRevision,
  noListos,
  ingresados,
  serverTernerosCount,
  onViewDetail,
  onVetAction,
}: VetIngresosProps) {
  const pg = usePagination(listos);
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "En Revisión", count: enRevision.length, border: "border-amber-300", bg: "bg-amber-50", text: "text-amber-800", icon: <Clock size={18} className="text-amber-500" /> },
          { label: "Listos", count: listos.length, border: "border-emerald-300", bg: "bg-emerald-50", text: "text-emerald-800", icon: <CheckCircle size={18} className="text-emerald-500" /> },
          { label: "No Listos", count: noListos.length, border: "border-red-300", bg: "bg-red-50", text: "text-red-800", icon: <AlertTriangle size={18} className="text-red-500" /> },
          { label: "Ingresados", count: ingresados.length, border: "border-blue-300", bg: "bg-blue-50", text: "text-blue-800", icon: <Home size={18} className="text-blue-500" /> },
        ].map(({ label, count, border, bg, text, icon }) => (
          <div key={label} className={`border-2 ${border} ${bg} rounded-xl p-5`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground">{label}</p>
              {icon}
            </div>
            <p className={`font-serif text-4xl font-bold ${text}`}>{count}</p>
            <p className="font-mono text-xs text-muted-foreground mt-1 uppercase tracking-wider">terneros</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold text-foreground">Ingresos Futuros — Listos para Ingresar</h2>
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{listos.length} listos de {serverTernerosCount} totales</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted border-b border-border">
                {["Identificación", "Nacimiento", "Vaca Madre", "Sexo", "Peso", "Est. General", "Estado", "Acciones"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 font-mono text-xs font-semibold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {listos.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    No hay terneros marcados como LISTO por los parteros.
                  </td>
                </tr>
              ) : (
                pg.items.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap text-foreground">{animalNumber(t)}</p>
                      {t.botonIdentificatorio && <p className="font-mono text-xs text-muted-foreground">Btn {formatAnimalId(t.botonIdentificatorio)}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">{fmtShort(t.fechaNacimiento)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{formatAnimalId(t.vacaMadre)}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{t.sexo === "M" ? "Macho" : "Hembra"}</td>
                    <td className="px-4 py-3 font-mono text-xs">{t.peso} kg</td>
                    <td className="px-4 py-3"><EstadoText estado={t.estadoGeneral} /></td>
                    <td className="px-4 py-3"><StatusPill estado={t.estadoPreparto} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => onViewDetail(t)}
                          className="tap-target gap-1 px-2.5 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 transition-all"
                        >
                          <Eye size={11} /> Ver
                        </button>
                        {onVetAction ? (
                          <button
                            onClick={() => onVetAction(t.id, "INGRESADO")}
                            className="tap-target px-2.5 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-200 transition-all whitespace-nowrap"
                          >
                            Ingresar
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 pb-4">
          <Pagination page={pg} onPageChange={pg.setPage} label="terneros listos" />
        </div>
      </div>
    </div>
  );
}
