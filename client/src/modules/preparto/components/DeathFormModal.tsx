import { useState, type FormEvent } from "react";
import { CAUSAS_MUERTE, type CausaMuerte } from "../../../types/ternero";

interface DeathTernero {
  id: string;
  senasaId?: string;
  caravana?: string;
}

interface DeathFormModalProps {
  ternero: DeathTernero;
  saving: boolean;
  error: string | null;
  onConfirm: (at: string, category: CausaMuerte, detail?: string) => void;
  onCancel: () => void;
}

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, "0");
}

function fechaDeHoy(): string {
  const now = new Date();
  return `${now.getFullYear()}-${dosDigitos(now.getMonth() + 1)}-${dosDigitos(now.getDate())}`;
}

export default function DeathFormModal({
  ternero,
  saving,
  error,
  onConfirm,
  onCancel,
}: DeathFormModalProps) {
  // Mismo instante inicial para fecha y hora.
  const [inicial] = useState(() => {
    const now = new Date();
    return {
      fecha: `${now.getFullYear()}-${dosDigitos(now.getMonth() + 1)}-${dosDigitos(now.getDate())}`,
      hora: `${dosDigitos(now.getHours())}:${dosDigitos(now.getMinutes())}`,
    };
  });

  const [fecha, setFecha] = useState(inicial.fecha);
  const [hora, setHora] = useState(inicial.hora);
  const [categoria, setCategoria] = useState<CausaMuerte | "">("");
  const [detalle, setDetalle] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const detalleObligatorio = categoria === "OTRA";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const at = `${fecha}T${hora}:00`;

    if (!categoria) {
      setLocalError("Seleccioná una causa de muerte.");
      return;
    }

    const detalleLimpio = detalle.trim();
    if (detalleObligatorio && !detalleLimpio) {
      setLocalError("El texto explicativo es obligatorio cuando la categoría es Otra.");
      return;
    }

    setLocalError(null);
    onConfirm(at, categoria, detalleLimpio || undefined);
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="death-title"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-card border border-border rounded-2xl shadow-lg w-full max-w-md p-5 space-y-4"
      >
        <div>
          <h2 id="death-title" className="font-serif text-lg font-bold text-foreground">
            Registrar muerte
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {ternero.senasaId || ternero.caravana || ternero.id}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Fecha
            </span>
            <input
              type="date"
              value={fecha}
              max={fechaDeHoy()}
              onChange={(e) => setFecha(e.target.value)}
              className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background"
              required
            />
          </label>
          <label className="block">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Hora
            </span>
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background"
              required
            />
          </label>
        </div>

        <label className="block">
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Causa de muerte
          </span>
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as CausaMuerte | "")}
            className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background"
            required
          >
            <option value="">Seleccioná una causa...</option>
            {CAUSAS_MUERTE.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Detalle explicativo ({detalleObligatorio ? "obligatorio" : "opcional"})
          </span>
          <textarea
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
            maxLength={200}
            rows={3}
            placeholder="Ej.: Cuadro respiratorio que derivó en falla cardíaca..."
            className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background"
            required={detalleObligatorio}
          />
          <span className="block text-right text-xs text-muted-foreground">
            {detalle.length}/200
          </span>
        </label>

        {(localError || error) && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
          >
            {localError ?? error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-3 py-2 rounded-lg text-sm border border-border hover:bg-muted"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-3 py-2 rounded-lg text-sm bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
          >
            {saving ? "Registrando..." : "Registrar muerte"}
          </button>
        </div>
      </form>
    </div>
  );
}
