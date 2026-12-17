"use client";

import { Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { CUSTOMER_PROFILE_SORT_KEYS, CUSTOMER_TYPE_LABELS, searchCustomers, sortCustomers } from "@/lib/users";
import { paginate } from "@/lib/paginate";
import { parseTableParams, type TableParams } from "@/lib/table-params";
import { SearchBox } from "@/app/ui/search-box";
import { NoResults, Pagination, SortHeader } from "@/app/ui/table-controls";
import { Loading } from "@/app/ui/loading";
import { useSessionUser } from "@/app/ui/use-demo";
import { StaffHeader } from "../staff-header";
import { BulkCustomersTable, type CustomerRow } from "./bulk-customers-table";

const PAGE_SIZE = 10;
const BASE_PATH = "/staff/customers";
// With no sort in the URL, list customers A–Z by name.
const DEFAULT_SORT = { sort: "name", dir: "asc" } as const;

export default function StaffCustomersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <StaffCustomers />
    </Suspense>
  );
}

function StaffCustomers() {
  const user = useSessionUser("staff");
  const searchParams = useSearchParams();
  if (!user) return <Loading />;
  const params = parseTableParams(Object.fromEntries(searchParams), CUSTOMER_PROFILE_SORT_KEYS, DEFAULT_SORT);

  return (
    <>
      <StaffHeader name={user.name} current="/staff/customers" />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Customer profiles</h1>
        </div>

        <CustomersTable
          params={params}
          search={
            <SearchBox
              basePath={BASE_PATH}
              initialQuery={params.q}
              sort={params.sort}
              dir={params.dir}
              placeholder="Name, email or type"
            />
          }
        />
      </main>
    </>
  );
}

// Order of work: search → sort → cut out one page.
function CustomersTable({ params, search }: { params: TableParams; search: ReactNode }) {
  const matching: CustomerRow[] = sortCustomers(searchCustomers(params.q), params.sort, params.dir).map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    typeLabel: CUSTOMER_TYPE_LABELS[c.customerType],
    level: c.level,
  }));
  const { items, page, totalPages, totalItems, firstItem, lastItem } = paginate(matching, params.page, PAGE_SIZE);

  return (
    <BulkCustomersTable
      search={search}
      empty={<NoResults query={params.q} noun="customers" hint="Try part of a name, an email, or a type like garage." />}
      rows={items}
      matching={matching}
      headers={
        <>
          <SortHeader label="Customer" sortKey="name" params={params} basePath={BASE_PATH} />
          <SortHeader label="Type" sortKey="type" params={params} basePath={BASE_PATH} className="hidden md:table-cell" />
          <SortHeader label="Current level" sortKey="level" params={params} basePath={BASE_PATH} className="hidden md:table-cell" />
        </>
      }
      footer={
        <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing {firstItem}–{lastItem} of {totalItems} {params.q ? "matching " : ""}customer
            {totalItems === 1 ? "" : "s"}
          </p>
          <Pagination params={params} basePath={BASE_PATH} page={page} totalPages={totalPages} />
        </div>
      }
    />
  );
}
