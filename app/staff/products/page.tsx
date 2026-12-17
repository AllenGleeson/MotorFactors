"use client";

import { Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { lastUploadPartNumbers, searchParts, sortParts, STAFF_SORT_KEYS } from "@/lib/parts";
import { paginate } from "@/lib/paginate";
import { parseTableParams, type TableParams } from "@/lib/table-params";
import { SearchBox } from "@/app/ui/search-box";
import { NoResults, Pagination, SortHeader } from "@/app/ui/table-controls";
import { Loading } from "@/app/ui/loading";
import { useSessionUser } from "@/app/ui/use-demo";
import { StaffHeader } from "../staff-header";
import { BulkProductsTable } from "./bulk-products-table";
import { UploadPartsButton } from "./upload-parts";

const PAGE_SIZE = 10;
const BASE_PATH = "/staff/products";
// With no sort in the URL, show the most recently uploaded parts first.
const DEFAULT_SORT = { sort: "uploaded", dir: "desc" } as const;

export default function StaffProductsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <StaffProducts />
    </Suspense>
  );
}

// Staff see the raw CSV data (list price, exact stock) plus when it was uploaded.
function StaffProducts() {
  const user = useSessionUser("staff");
  const searchParams = useSearchParams();
  if (!user) return <Loading />;
  const params = parseTableParams(Object.fromEntries(searchParams), STAFF_SORT_KEYS, DEFAULT_SORT);

  return (
    <>
      <StaffHeader name={user.name} current="/staff/products" />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Products</h1>
          <UploadPartsButton />
        </div>

        <ProductsTable
          params={params}
          search={<SearchBox basePath={BASE_PATH} initialQuery={params.q} sort={params.sort} dir={params.dir} />}
        />
      </main>
    </>
  );
}

// Order of work: search → sort → cut out one page. Staff see unpublished parts too.
function ProductsTable({ params, search }: { params: TableParams; search: ReactNode }) {
  const matching = sortParts(searchParts(params.q, { includeUnpublished: true }), params.sort, params.dir);
  const { items, page, totalPages, totalItems, firstItem, lastItem } = paginate(matching, params.page, PAGE_SIZE);

  return (
    <BulkProductsTable
      search={search}
      empty={<NoResults query={params.q} />}
      recentUpload={lastUploadPartNumbers()}
      rows={items}
      matching={matching.map(({ partNumber, description, stock, published }) => ({
        partNumber,
        description,
        stock,
        published,
      }))}
      headers={
        <>
          <SortHeader label="Part no." sortKey="part" params={params} basePath={BASE_PATH} />
          <SortHeader label="Description" sortKey="description" params={params} basePath={BASE_PATH} className="hidden md:table-cell" />
          <SortHeader label="List price" sortKey="list" params={params} basePath={BASE_PATH} align="right" />
          <SortHeader label="Stock" sortKey="stock" params={params} basePath={BASE_PATH} align="right" />
          <SortHeader label="Uploaded" sortKey="uploaded" params={params} basePath={BASE_PATH} className="hidden md:table-cell" />
          <SortHeader label="Status" sortKey="published" params={params} basePath={BASE_PATH} className="hidden md:table-cell" />
        </>
      }
      footer={
        <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing {firstItem}–{lastItem} of {totalItems} {params.q ? "matching " : ""}part{totalItems === 1 ? "" : "s"}
          </p>
          <Pagination params={params} basePath={BASE_PATH} page={page} totalPages={totalPages} />
        </div>
      }
    />
  );
}
