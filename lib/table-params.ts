// Search, sort and page all live in the URL, e.g. /account?q=brake&sort=price&dir=desc&page=2.
// This file reads them safely and builds links back to a table. Each page says which
// columns it can be sorted by, so a sort meant for one page is ignored on another.

export type SortDir = "asc" | "desc";

export type TableParams = {
  q: string;
  sort?: string; // always one of the page's allowed sort keys (checked in parseTableParams)
  dir: SortDir;
  page: number;
  defaultSort?: DefaultSort; // the page's order when the URL has no sort, if it has one
};

export type DefaultSort = { sort: string; dir: SortDir };

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// Anything unexpected in the URL falls back to a safe default instead of erroring.
// `defaultSort` is used when the URL has no (valid) sort, e.g. newest uploads first.
export function parseTableParams(
  raw: RawParams,
  allowedSorts: readonly string[],
  defaultSort?: DefaultSort,
): TableParams {
  const sort = first(raw.sort);
  const page = Number.parseInt(first(raw.page), 10);
  const sorted = allowedSorts.includes(sort)
    ? { sort, dir: first(raw.dir) === "desc" ? ("desc" as const) : ("asc" as const) }
    : (defaultSort ?? { sort: undefined, dir: "asc" as const });
  return {
    q: first(raw.q).trim(),
    ...sorted,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    defaultSort,
  };
}

// Builds e.g. /account?q=brake&sort=price, leaving out anything at its default.
// (A sort equal to the page's default is left out by SortHeader, which knows it.)
export function tableHref(basePath: string, { q, sort, dir, page }: Partial<TableParams>): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (sort) {
    params.set("sort", sort);
    if (dir === "desc") params.set("dir", "desc");
  }
  if (page && page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
