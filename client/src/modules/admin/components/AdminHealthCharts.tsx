import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { FilaMuerteSemanaVida, PuntoSupervivencia } from "../../../utils/adminMetrics";

export function RankingCausas({
  ranking,
  emptyLabel = "Sin causas registradas",
}: {
  ranking: Array<{ etiqueta: string; cantidad: number }>;
  emptyLabel?: string;
}) {
  if (ranking.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  const maximo = Math.max(...ranking.map((fila) => fila.cantidad), 1);
  return (
    <div className="space-y-2">
      {ranking.map((fila) => (
        <div key={fila.etiqueta} className="space-y-1">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-foreground">{fila.etiqueta}</span>
            <span className="font-mono text-muted-foreground">{fila.cantidad}</span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-red-500"
              style={{ width: `${(fila.cantidad / maximo) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CurvaSupervivenciaChart({
  puntos,
}: {
  puntos: PuntoSupervivencia[];
}) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={puntos} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(44,30,9,0.07)" vertical={false} />
          <XAxis
            dataKey="dia"
            tickFormatter={(dia) => `D${dia}`}
            tick={{ fontSize: 11, fill: "#6B5F4A" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={(valor) => `${valor}%`}
            tick={{ fontSize: 11, fill: "#6B5F4A" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(valor: number) => [`${valor}%`, "Vivos"]}
            labelFormatter={(dia) => `Día ${dia}`}
          />
          <Line
            type="monotone"
            dataKey="porcentajeVivo"
            stroke="#16a34a"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "#16a34a" }}
            name="Terneros vivos"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MuertesSemanaChart({ filas }: { filas: FilaMuerteSemanaVida[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={filas} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(44,30,9,0.07)" vertical={false} />
          <XAxis
            dataKey="etiqueta"
            tick={{ fontSize: 11, fill: "#6B5F4A" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6B5F4A" }} axisLine={false} tickLine={false} />
          <Tooltip />
          <Bar dataKey="preparto" name="Pre-parto" stackId="muertes" fill="#f59e0b" />
          <Bar dataKey="guachera" name="Guachera" stackId="muertes" fill="#ef4444" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
