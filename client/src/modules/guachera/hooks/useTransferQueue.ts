import { useCallback, useEffect, useState } from "react";
import {
  ApiRequestError,
  admitCalf,
  getCalf,
  getReadyForTransfer,
  type AdmissionRequest,
  type CalfResponse,
  type CalfSummary,
} from "../../../api/calves";

export interface UseTransferQueueParams {
  onAdmitted: (calf: CalfResponse) => void;
}

export interface UseTransferQueueReturn {
  // Queue
  calves: CalfSummary[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;

  // Dialog lifecycle
  dialogOpen: boolean;
  activeSummary: CalfSummary | null;
  detail: CalfResponse | null;
  detailLoading: boolean;
  detailError: string | null;

  // Admission
  submitting: boolean;
  submitError: string | null;

  // Actions
  open: (id: string) => Promise<void>;
  close: () => void;
  admit: (id: string, body: AdmissionRequest) => Promise<void>;
}

const STATUS_WITH_BACKEND_MESSAGE = [400, 404, 409, 422];

function describeError(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) {
    const backendMessage = error.body?.message;
    if (backendMessage && STATUS_WITH_BACKEND_MESSAGE.includes(error.status)) {
      return backendMessage;
    }
  }
  return fallback;
}

export function useTransferQueue({ onAdmitted }: UseTransferQueueParams): UseTransferQueueReturn {
  const [calves, setCalves] = useState<CalfSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeSummary, setActiveSummary] = useState<CalfSummary | null>(null);
  const [detail, setDetail] = useState<CalfResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getReadyForTransfer();
      setCalves(list);
    } catch (err) {
      setError(describeError(err, "No se pudo cargar la cola de traslado."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const open = useCallback(
    async (id: string) => {
      const summary = calves.find((calf) => calf.id === id) ?? null;
      setActiveSummary(summary);
      setDetail(null);
      setDetailError(null);
      setSubmitError(null);
      setDialogOpen(true);
      setDetailLoading(true);
      try {
        const calf = await getCalf(id);
        setDetail(calf);
      } catch (err) {
        setDetailError(describeError(err, "No se pudo cargar la ficha del ternero."));
      } finally {
        setDetailLoading(false);
      }
    },
    [calves]
  );

  const close = useCallback(() => {
    if (submitting) return;
    setDialogOpen(false);
    setActiveSummary(null);
    setDetail(null);
    setDetailError(null);
    setSubmitError(null);
  }, [submitting]);

  const admit = useCallback(
    async (id: string, body: AdmissionRequest) => {
      setSubmitting(true);
      setSubmitError(null);
      try {
        const calf = await admitCalf(id, body);
        setDialogOpen(false);
        setActiveSummary(null);
        setDetail(null);
        await refresh();
        onAdmitted(calf);
      } catch (err) {
        setSubmitError(
          describeError(err, "No se pudo completar el alta. Verificá la conexión e intentá de nuevo.")
        );
        // A 409 means the calf is no longer admittable (already admitted or terminal).
        // Resync the queue so the stale row disappears.
        if (err instanceof ApiRequestError && err.status === 409) {
          await refresh();
        }
      } finally {
        setSubmitting(false);
      }
    },
    [refresh, onAdmitted]
  );

  return {
    calves,
    loading,
    error,
    refresh,
    dialogOpen,
    activeSummary,
    detail,
    detailLoading,
    detailError,
    submitting,
    submitError,
    open,
    close,
    admit,
  };
}
