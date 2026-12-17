"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import type { PriceLevel } from "@/lib/users";
import { CUSTOMER_SORT_KEYS, searchParts, sortParts } from "@/lib/parts";
import { paginate } from "@/lib/paginate";
import { parseTableParams, type TableParams } from "@/lib/table-params";
import { formatEuro, LEVEL_DISCOUNT_PERCENT, priceForLevel } from "@/lib/pricing";
import { AppHeader } from "@/app/ui/app-header";
import { LevelBadge } from "@/app/ui/level-badge";
import { SearchBox } from "@/app/ui/search-box";
import { NoResults, Pagination, SortHeader } from "@/app/ui/table-controls";
import { Loading } from "@/app/ui/loading";
import { useSessionUser } from "@/app/ui/use-demo";

// At or below this, stock shows as "Low" so garages know to ring ahead.
const LOW_STOCK_THRESHOLD = 5;
const PAGE_SIZE = 10;
const BASE_PATH = "/account";

export default function AccountPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AccountHome />
    </Suspense>
  );
}

function AccountHome() {
  const user = useSessionUser("customer");
  const searchParams = useSearchParams();
  if (!user) return <Loading />;

  const params = parseTableParams(Object.fromEntries(searchParams), CUSTOMER_SORT_KEYS);

  return (
    <>
      <AppHeader
        name={user.name}
        detail={<LevelBadge level={user.level} />}
      />

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Parts &amp; prices</h1>
          <p className="mt-1 text-slate-500">
            <span className="rounded-md bg-brand-100 px-1.5 py-0.5 font-semibold text-brand-900">
              {LEVEL_DISCOUNT_PERCENT[user.level]}% off list
            </span>{" "}
            on every part with your <span className="capitalize">{user.level}</span> account. All prices are ex VAT.
          </p>
        </div>

        <SearchBox basePath={BASE_PATH} initialQuery={params.q} sort={params.sort} dir={params.dir} />
        <PartsTable level={user.level} params={params} />
      </main>
    </>
  );
}

function StockPill({ stock }: { stock: number }) {
  const [label, style] =
    stock === 0
      ? ["Out of stock", "bg-red-50 text-red-700 ring-red-200"]
      : stock <= LOW_STOCK_THRESHOLD
        ? [`Low · ${stock}`, "bg-amber-50 text-amber-800 ring-amber-200"]
        : [`In stock · ${stock}`, "bg-emerald-50 text-emerald-700 ring-emerald-200"];
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${style}`}>
      {label}
    </span>
  );
}

// The level comes from the logged-in customer's account.
// Order of work: search → price → sort → cut out one page.
function PartsTable({ level, params }: { level: PriceLevel; params: TableParams }) {
  const priced = searchParts(params.q).map((part) => ({
    ...part,
    yourPriceCents: priceForLevel(part.listPriceCents, level),
  }));
  const { items: rows, page, totalPages, totalItems, firstItem, lastItem } = paginate(
    sortParts(priced, params.sort, params.dir),
    params.page,
    PAGE_SIZE,
  );

  if (totalItems === 0) return <NoResults query={params.q} />;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full cursor-default text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-500">
            <tr>
              <SortHeader label="Part no." sortKey="part" params={params} basePath={BASE_PATH} />
              <SortHeader label="Description" sortKey="description" params={params} basePath={BASE_PATH} className="hidden sm:table-cell" />
              <SortHeader label="Price" sortKey="price" params={params} basePath={BASE_PATH} align="right" />
              <SortHeader label="Stock" sortKey="stock" params={params} basePath={BASE_PATH} className="hidden sm:table-cell" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.partNumber} className="border-b border-slate-100 last:border-0 even:bg-slate-50/60 hover:bg-navy-50/70">
                <td className="px-4 py-2">
                  <span className="font-mono text-[13px] font-medium whitespace-nowrap text-navy-800">
                    {row.partNumber}
                  </span>
                  {/* On phones the description and stock sit under the part number instead of their own columns. */}
                  <span className="mt-0.5 block text-slate-700 sm:hidden">{row.description}</span>
                  <span className="mt-1 block sm:hidden">
                    <StockPill stock={row.stock} />
                  </span>
                </td>
                <td className="hidden px-4 py-2 text-slate-700 sm:table-cell">{row.description}</td>
                <td className="px-4 py-2 text-right whitespace-nowrap tabular-nums">
                  {/* Your price, with the list price crossed out underneath. */}
                  <span className="block font-semibold text-slate-900">{formatEuro(row.yourPriceCents)}</span>
                  <span className="block text-xs text-slate-400 line-through">
                    <span className="sr-only">List price </span>
                    {formatEuro(row.listPriceCents)}
                  </span>
                </td>
                <td className="hidden px-4 py-2 sm:table-cell">
                  <StockPill stock={row.stock} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Showing {firstItem}–{lastItem} of {totalItems} {params.q ? "matching " : ""}part{totalItems === 1 ? "" : "s"}
        </p>
        <Pagination params={params} basePath={BASE_PATH} page={page} totalPages={totalPages} />
      </div>
    </div>
  );
}
