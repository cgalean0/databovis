/** Default page size for lists of animals (spec 023 S6: never show every animal at once). */
export const ANIMAL_PAGE_SIZE = 20;

export interface Page<T> {
  items: T[];
  /** 1-based page actually shown, clamped to the available pages. */
  page: number;
  totalPages: number;
  total: number;
  /** 1-based position of the first and last item shown; 0 when the list is empty. */
  firstItem: number;
  lastItem: number;
}

/** Slices one page out of a list. A page past the end falls back to the last page. */
export function paginate<T>(list: readonly T[], page: number, pageSize: number = ANIMAL_PAGE_SIZE): Page<T> {
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (current - 1) * pageSize;
  const items = list.slice(start, start + pageSize);
  return {
    items,
    page: current,
    totalPages,
    total,
    firstItem: total === 0 ? 0 : start + 1,
    lastItem: start + items.length,
  };
}

export type PageToken = number | "ellipsis";

/** Page buttons to show: first, last, the current one and its neighbours, with ellipses between gaps. */
export function getPageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set<number>([1, total, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((value) => pages.add(value));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((value) => pages.add(value));
  const sorted = [...pages].filter((value) => value >= 1 && value <= total).sort((a, b) => a - b);
  const tokens: PageToken[] = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) tokens.push("ellipsis");
    tokens.push(value);
  });
  return tokens;
}
