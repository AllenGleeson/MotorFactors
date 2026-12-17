"use client";

import Link from "next/link";
import { resetDb } from "@/lib/demo-db";
import { listParts } from "@/lib/parts";
import { listCustomers, PRICE_LEVELS } from "@/lib/users";
import { formatDate } from "@/lib/dates";
import { Loading } from "@/app/ui/loading";
import { useSessionUser } from "@/app/ui/use-demo";
import { StaffHeader } from "./staff-header";

export default function StaffPage() {
  const user = useSessionUser("staff");
  if (!user) return <Loading />;

  const parts = listParts();
  const latestUpload = parts.map((p) => p.uploadedAt).sort().at(-1);
  const customers = listCustomers();
  const levelCounts = PRICE_LEVELS.map((level) => ({
    level,
    count: customers.filter((c) => c.level === level).length,
  }));

  return (
    <>
      <StaffHeader name={user.name} current="/staff" />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Staff dashboard</h1>
          <p className="mt-1 text-slate-500">Manage the parts list and customer price levels.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <DashboardCard
            href="/staff/products"
            title="Products"
            description="See every part from the uploaded price lists, with list price, stock and upload date."
            stat={`${parts.length} parts`}
            detail={latestUpload ? `Last upload ${formatDate(latestUpload)}` : "No uploads yet"}
          />
          <DashboardCard
            href="/staff/customers"
            title="Customer profiles"
            description="See each trade customer's details and change their price level."
            stat={`${customers.length} customers`}
            detail={levelCounts.map((l) => `${l.count} ${l.level}`).join(" · ")}
          />
        </div>

        <p className="text-sm text-slate-500">
          This demo keeps changes in your browser only.{" "}
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Reset all parts, uploads and price levels back to the starting data?")) resetDb();
            }}
            className="cursor-pointer text-navy-700 underline hover:text-navy-900"
          >
            Reset demo data
          </button>
        </p>
      </main>
    </>
  );
}

function DashboardCard({
  href,
  title,
  description,
  stat,
  detail,
}: {
  href: string;
  title: string;
  description: string;
  stat: string;
  detail: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-navy-600 hover:shadow-md"
    >
      <div>
        <h2 className="flex items-center justify-between text-lg font-semibold text-navy-900">
          {title}
          <span aria-hidden="true" className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-500">
            →
          </span>
        </h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div>
        <p className="text-2xl font-semibold text-slate-900">{stat}</p>
        <p className="text-sm text-slate-500">{detail}</p>
      </div>
    </Link>
  );
}
