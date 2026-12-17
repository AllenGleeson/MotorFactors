"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { Logo } from "./logo";

// Top bar for logged-in pages: logo on the left, who's logged in on the right.
export function AppHeader({ name, detail }: { name: string; detail?: ReactNode }) {
  const router = useRouter();

  return (
    <header className="border-t-4 border-b border-t-brand-500 border-b-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo compact />
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {/* Name and badge in one line; stacked on phones so the name isn't cut short. */}
          <div className="flex min-w-0 flex-col items-end gap-0.5 sm:flex-row sm:items-center sm:gap-2">
            <p className="max-w-full truncate text-sm font-semibold text-slate-900">{name}</p>
            {detail && <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">{detail}</div>}
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/");
            }}
            className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-sm whitespace-nowrap font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
