import { AlertTriangle, RotateCcw } from "lucide-react";

interface AdminLoadStatusProps {
  loading: boolean;
  error: string | null;
  warning: string | null;
  reload: () => void;
}

/** Loading, error and partial-data notices of `useAdminHealthData`, shared by the admin panels that read it. */
export default function AdminLoadStatus({ loading, error, warning, reload }: AdminLoadStatusProps) {
  return (
    <>
      {loading && (
        <div className="bg-card border border-border rounded-xl p-6 text-sm text-muted-foreground">
          Cargando indicadores desde la API…
        </div>
      )}

      {error && (
        <div role="alert" aria-live="assertive" className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-800">
          <AlertTriangle size={17} className="mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 text-xs font-semibold">
            <RotateCcw size={13} /> Reintentar
          </button>
        </div>
      )}

      {warning && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
          {warning}
        </div>
      )}
    </>
  );
}
