import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { ANIMAL_PAGE_SIZE, getPageTokens, paginate, type Page } from "../../utils/pagination";

/**
 * Page state for a list. The page is clamped on every render, so a list that
 * shrinks (filters, a calf that left) never shows an empty page.
 */
export function usePagination<T>(list: readonly T[], pageSize: number = ANIMAL_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const current = paginate(list, page, pageSize);
  return { ...current, setPage, reset: () => setPage(1) };
}

interface PaginationProps {
  page: Page<unknown>;
  onPageChange: (page: number) => void;
  /** What the list holds, for the screen-reader label, e.g. "animales". */
  label?: string;
}

const buttonBase =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40";

/** Page navigation with "Mostrando 1–20 de 143". Hidden when everything fits in one page. */
export function Pagination({ page, onPageChange, label = "animales" }: PaginationProps) {
  if (page.totalPages <= 1) return null;
  const tokens = getPageTokens(page.page, page.totalPages);
  return (
    <nav aria-label={`Paginación de ${label}`} className="flex flex-col items-center gap-3 pt-3 sm:flex-row sm:justify-between">
      <p className="text-sm text-muted-foreground tabular-nums">
        Mostrando {page.firstItem}–{page.lastItem} de {page.total}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page.page - 1)}
          disabled={page.page === 1}
          aria-label="Página anterior"
          className={`${buttonBase} gap-1 border-border bg-card px-3 text-foreground hover:bg-muted`}
        >
          <ChevronLeft size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Anterior</span>
        </button>
        {tokens.map((token, index) =>
          token === "ellipsis" ? (
            <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-muted-foreground">
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              onClick={() => onPageChange(token)}
              aria-label={`Página ${token}`}
              aria-current={token === page.page ? "page" : undefined}
              className={`${buttonBase} px-2 ${
                token === page.page
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {token}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPageChange(page.page + 1)}
          disabled={page.page === page.totalPages}
          aria-label="Página siguiente"
          className={`${buttonBase} gap-1 border-border bg-card px-3 text-foreground hover:bg-muted`}
        >
          <span className="hidden sm:inline">Siguiente</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
