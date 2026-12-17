export type Page<T> = {
  items: T[];
  page: number; // 1-based, clamped to a real page
  totalPages: number;
  totalItems: number;
  firstItem: number; // 1-based position of the first item shown, for "Showing 11–20 of 45"
  lastItem: number;
};

// Cuts one page out of a list. A page number past the end shows the last page.
export function paginate<T>(items: T[], requestedPage: number, pageSize: number): Page<T> {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage)), totalPages);
  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return {
    items: pageItems,
    page,
    totalPages,
    totalItems: items.length,
    firstItem: pageItems.length ? start + 1 : 0,
    lastItem: start + pageItems.length,
  };
}
