import Link from "next/link";
import { tableHref, type SortDir, type TableParams } from "@/lib/table-params";

// Column heading that sorts the table when clicked: first click A→Z / low→high, second
// click Z→A / high→low, third click back to the page's default order. The column the
// page is sorted by by default just flips between its two directions. Changing the sort
// goes back to page 1.
export function SortHeader({
  label,
  sortKey,
  params,
  basePath,
  align = "left",
  className = "",
}: {
  label: string;
  sortKey: string;
  params: TableParams;
  basePath: string;
  align?: "left" | "right";
  className?: string;
}) {
  const active = params.sort === sortKey;
  const arrow = active ? (params.dir === "asc" ? "↑" : "↓") : "↕";
  return (
    <th
      aria-sort={active ? (params.dir === "asc" ? "ascending" : "descending") : undefined}
      className={`px-4 py-2.5 ${align === "right" ? "text-right" : ""} ${className}`}
    >
      <Link
        href={tableHref(basePath, { q: params.q, ...nextSort(params, sortKey) })}
        scroll={false}
        className={`inline-flex items-center gap-1 uppercase hover:text-navy-800 ${active ? "text-navy-800" : ""}`}
      >
        {label}
        <span aria-hidden="true" className={active ? "text-brand-600" : "text-slate-300"}>
          {arrow}
        </span>
      </Link>
    </th>
  );
}

// What clicking a column heading changes the sort to. No sort means the default order.
function nextSort({ sort, dir, defaultSort }: TableParams, column: string): { sort?: string; dir?: SortDir } {
  const isDefaultColumn = defaultSort?.sort === column;
  let next: { sort?: string; dir?: SortDir };
  if (sort !== column) next = { sort: column, dir: isDefaultColumn ? defaultSort.dir : "asc" };
  else if (isDefaultColumn) next = { sort: column, dir: dir === "asc" ? "desc" : "asc" };
  else if (dir === "asc") next = { sort: column, dir: "desc" };
  else next = {}; // third click: back to the default order

  // Keep URLs tidy: the default order needs no sort in the URL.
  const isDefault = defaultSort && next.sort === defaultSort.sort && next.dir === defaultSort.dir;
  return isDefault ? {} : next;
}

export function Pagination({
  params,
  basePath,
  page,
  totalPages,
}: {
  params: TableParams;
  basePath: string;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => tableHref(basePath, { ...params, page: p });
  const base = "rounded-lg px-3 py-1.5 text-sm font-medium";
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav aria-label="Pages" className="flex items-center gap-1">
      {page > 1 ? (
        <Link href={href(page - 1)} scroll={false} className={`${base} text-slate-600 hover:bg-slate-100`}>
          ← Previous
        </Link>
      ) : (
        <span className={`${base} text-slate-300`}>← Previous</span>
      )}
      {pages.map((p) =>
        p === page ? (
          <span key={p} aria-current="page" className={`${base} bg-navy-900 text-white`}>
            {p}
          </span>
        ) : (
          <Link key={p} href={href(p)} scroll={false} className={`${base} text-slate-600 hover:bg-slate-100`}>
            {p}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={href(page + 1)} scroll={false} className={`${base} text-slate-600 hover:bg-slate-100`}>
          Next →
        </Link>
      ) : (
        <span className={`${base} text-slate-300`}>Next →</span>
      )}
    </nav>
  );
}

// Shown instead of the table when a search finds nothing.
export function NoResults({
  query,
  noun = "parts",
  hint = "Try a part number, or fewer words.",
}: {
  query: string;
  noun?: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <p className="font-medium text-slate-900">
        No {noun} match &ldquo;{query}&rdquo;
      </p>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
    </div>
  );
}
