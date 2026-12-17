"use client";

// Shared pieces for staff tables where several rows can be ticked and changed at once
// (based on the barron-sports admin): row selection, the selection bar and Actions menu,
// a confirm dialog, and the result message.

import { useEffect, useRef, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import type { BulkResult } from "@/lib/bulk-result";

/**
 * Row selection. `matchingIds` is every row that matches the current search, on every
 * page, so "select all" really means all of them. Rows that stop matching drop out.
 */
export function useRowSelection(matchingIds: string[]) {
  const [picked, setPicked] = useState<string[]>([]);
  const matching = new Set(matchingIds);
  const selected = picked.filter((id) => matching.has(id));
  const selectedSet = new Set(selected);
  const isSelected = (id: string) => selectedSet.has(id);
  const toggle = (id: string, on: boolean) => setPicked(on ? [...selected, id] : selected.filter((x) => x !== id));

  return {
    selected,
    isSelected,
    total: matchingIds.length,
    allSelected: matchingIds.length > 0 && selected.length === matchingIds.length,
    someSelected: selected.length > 0 && selected.length < matchingIds.length,
    toggle,
    setAll: (on: boolean) => setPicked(on ? matchingIds : []),
    // Replace the selection with exactly these rows.
    select: (ids: string[]) => setPicked(ids),
    clear: () => setPicked([]),
    // Props for a <tr>: clicking anywhere on the row ticks it, except on its own
    // controls (checkbox, select, buttons, links) or while selecting text.
    rowProps: (id: string) => ({
      "aria-selected": isSelected(id),
      onClick: (event: MouseEvent<HTMLTableRowElement>) => {
        if ((event.target as HTMLElement).closest("button, a, input, label, select")) return;
        if (window.getSelection()?.toString()) return;
        toggle(id, !isSelected(id));
      },
      className: `border-b border-slate-100 last:border-0 ${
        isSelected(id) ? "bg-brand-50 hover:bg-brand-100/60" : "even:bg-slate-50/60 hover:bg-navy-50/70"
      }`,
    }),
  };
}

export type Selection = ReturnType<typeof useRowSelection>;

type Notice = { ok: boolean; text: string; undo?: () => Promise<BulkResult> };

/**
 * Runs a bulk server action, then shows its message and clears the selection on success.
 * Pass `undoFor` to offer an Undo button: given the action's result, it returns the
 * action that reverses it (or undefined if there's nothing to undo).
 */
export function useBulkRunner(selection: Selection, onDone: () => void) {
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<Notice | null>(null);

  function run<U>(
    action: () => Promise<BulkResult<U>>,
    undoFor?: (undo: U) => () => Promise<BulkResult>,
  ) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setNotice({ ok: true, text: result.message, undo: result.undo && undoFor ? undoFor(result.undo) : undefined });
        selection.clear();
        onDone();
      } else {
        setNotice({ ok: false, text: result.error });
      }
    });
  }

  const noticeBanner = notice && (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm ${
        notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
      }`}
    >
      {notice.text}
      <span className="flex shrink-0 items-center gap-2">
        {notice.undo && (
          <button
            type="button"
            disabled={pending}
            // Undo doesn't offer its own Undo: running it replaces this message.
            onClick={() => run(notice.undo!)}
            className="cursor-pointer rounded-lg border border-emerald-300 bg-white px-3 py-1 font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
          >
            {pending ? "Undoing…" : "Undo"}
          </button>
        )}
        <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="cursor-pointer px-1">
          ✕
        </button>
      </span>
    </div>
  );

  return { pending, run, noticeBanner };
}

export type MenuItem = { label: string; onSelect: () => void } | "separator";

/** The search bar (if given) on the left, then "2 selected · Clear selection", then the Actions menu. */
export function SelectionBar({
  selection,
  actions,
  search,
  extra,
}: {
  selection: Selection;
  actions: MenuItem[];
  search?: ReactNode;
  extra?: ReactNode; // shown just before the Actions button
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* On phones the search bar gets a row of its own; from md up it sits beside the Actions button. */}
      <div className="w-full min-w-0 md:w-auto md:flex-1">{search}</div>
      {/* Always takes up the same space (hidden when empty) so the search box never changes width. */}
      <p
        className={`flex-1 text-sm whitespace-nowrap text-slate-500 tabular-nums md:w-48 md:flex-none md:text-right ${
          selection.selected.length === 0 ? "invisible" : ""
        }`}
      >
        <span className="font-medium text-slate-900">{selection.selected.length} selected</span>
        {" · "}
        <button type="button" onClick={selection.clear} className="cursor-pointer text-navy-700 hover:underline">
          Clear selection
        </button>
      </p>
      {extra}
      <ActionsMenu disabled={selection.selected.length === 0} items={actions} />
    </div>
  );
}

export function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      title={label}
      className="size-4 cursor-pointer accent-navy-900"
    />
  );
}

/** Header checkbox that ticks every matching row, on all pages. */
export function SelectAllCheckbox({ selection, noun }: { selection: Selection; noun: (n: number) => string }) {
  return (
    <Checkbox
      checked={selection.allSelected}
      indeterminate={selection.someSelected}
      onChange={selection.setAll}
      label={`Select all ${noun(selection.total)}`}
    />
  );
}

function ActionsMenu({ disabled, items }: { disabled: boolean; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close when clicking elsewhere or pressing Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: globalThis.MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        title={disabled ? "Tick at least one row first" : undefined}
        className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Actions <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {items.map((item, i) =>
            item === "separator" ? (
              <div key={i} className="my-1 border-t border-slate-100" />
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className="block w-full cursor-pointer px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

export function Modal({
  title,
  children,
  onCancel,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onCancel: () => void;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      role="presentation"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-navy-950/50 px-4 py-10"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className={`my-auto w-full ${wide ? "max-w-3xl" : "max-w-lg"} rounded-2xl bg-white p-6 shadow-xl`}
      >
        <h2 id="bulk-dialog-title" className="text-lg font-semibold text-slate-900">
          {title}
        </h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

export type ListItem = { id: string; title: ReactNode; subtitle?: ReactNode; note: ReactNode };

/** A scrollable list of rows in a dialog, e.g. "CLT-5620 Clutch kit … → published". */
export function ItemList({ heading, items }: { heading: string; items: ListItem[] }) {
  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{heading}</p>
      <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="min-w-0">
              {item.title} {item.subtitle && <span className="text-slate-600">{item.subtitle}</span>}
            </span>
            <span className="shrink-0 text-xs">{item.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const primaryButton =
  "cursor-pointer rounded-xl bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButton =
  "cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50";
