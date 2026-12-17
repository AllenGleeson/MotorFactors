"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { tableHref, type SortDir } from "@/lib/table-params";

const DEBOUNCE_MS = 250;

// Live search: as the user types, update ?q= in the URL (after a short pause).
// The server then re-filters and re-prices the table, so no prices are worked
// out in the browser. Still a normal GET form, so Enter / no-JavaScript works too.
// A new search keeps the current sort but goes back to page 1.
export function SearchBox({
  basePath,
  initialQuery,
  sort,
  dir,
  placeholder = "Part number or description",
}: {
  basePath: string; // the page the table is on, e.g. "/account"
  initialQuery: string;
  sort?: string;
  dir: SortDir;
  placeholder?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  // Cancel a waiting update if the page unmounts.
  useEffect(() => () => clearTimeout(timer.current), []);

  function search(query: string) {
    const url = tableHref(basePath, { q: query.trim(), sort, dir });
    // Transition keeps the current table on screen until the new one is ready.
    startTransition(() => router.replace(url, { scroll: false }));
  }

  function handleChange(next: string) {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => search(next), DEBOUNCE_MS);
  }

  function clear() {
    clearTimeout(timer.current);
    setValue("");
    search("");
    inputRef.current?.focus();
  }

  return (
    <Form action={basePath} className="flex gap-2">
      {/* Keep the sort when the form is submitted with Enter / without JavaScript. */}
      {sort && <input type="hidden" name="sort" value={sort} />}
      {sort && dir === "desc" && <input type="hidden" name="dir" value="desc" />}
      <div className="flex flex-1 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs focus-within:border-navy-600 focus-within:ring-4 focus-within:ring-navy-100">
        <label
          htmlFor="part-search"
          className="flex items-center gap-2 border-r border-slate-200 bg-slate-50 px-3 text-sm sm:px-4 font-medium text-slate-600"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-4 text-slate-400">
            <path
              fillRule="evenodd"
              d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z"
              clipRule="evenodd"
            />
          </svg>
          {/* Just the icon on phones, to leave room for typing; still read out by screen readers. */}
          <span className="sr-only sm:not-sr-only">Search</span>
        </label>
        <input
          ref={inputRef}
          id="part-search"
          name="q"
          type="search"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-slate-900 placeholder:text-slate-400 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        {isPending && (
          <span role="status" className="flex items-center pr-3 text-xs text-slate-400">
            Searching…
          </span>
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={clear}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
        >
          Clear
        </button>
      )}
    </Form>
  );
}
