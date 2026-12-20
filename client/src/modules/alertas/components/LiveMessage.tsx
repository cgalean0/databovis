interface LiveMessageProps {
  message: string | null;
}

/** Polite live region for success messages; always mounted so screen readers announce changes. */
export default function LiveMessage({ message }: LiveMessageProps) {
  return (
    <div role="status" aria-live="polite" className={message ? "mb-4" : undefined}>
      {message ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}
    </div>
  );
}
