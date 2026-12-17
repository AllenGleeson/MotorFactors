"use client";

import { useState, type ReactNode } from "react";
import { bulkSetCustomerLevel, undoCustomerLevels } from "@/app/actions/customers";
import type { PriceLevel } from "@/lib/users";
import { LEVEL_DISCOUNT_PERCENT } from "@/lib/pricing";
import { LevelBadge } from "@/app/ui/level-badge";
import { LevelSelect } from "@/app/ui/level-select";
import {
  Checkbox,
  ItemList,
  Modal,
  primaryButton,
  secondaryButton,
  SelectAllCheckbox,
  SelectionBar,
  useBulkRunner,
  useRowSelection,
} from "@/app/ui/bulk";

export type CustomerRow = {
  id: string;
  name: string;
  email: string;
  typeLabel: string;
  level: PriceLevel;
};

const LEVELS: PriceLevel[] = ["bronze", "silver", "gold"];
const plural = (n: number) => `${n} customer${n === 1 ? "" : "s"}`;
const titleCase = (level: PriceLevel) => level[0].toUpperCase() + level.slice(1);

export function BulkCustomersTable({
  rows,
  matching,
  headers,
  footer,
  search,
  empty,
}: {
  rows: CustomerRow[]; // the current page
  matching: CustomerRow[]; // every customer matching the search, across all pages
  headers: ReactNode; // the sortable <th> cells, rendered on the server
  footer: ReactNode; // "Showing…" + page links, rendered on the server
  search: ReactNode; // the search bar, shown beside the Actions button
  empty: ReactNode; // shown instead of the table when nothing matches the search
}) {
  const selection = useRowSelection(matching.map((c) => c.id));
  const [dialogOpen, setDialogOpen] = useState(false);
  // A level picked from one row's dropdown, waiting for "Are you sure?".
  const [rowChange, setRowChange] = useState<{ customer: CustomerRow; level: PriceLevel } | null>(null);
  const { pending, run, noticeBanner } = useBulkRunner(selection, () => {
    setDialogOpen(false);
    setRowChange(null);
  });

  // Every level change (bulk or one row) goes through here, so all of them get Undo.
  const changeLevel = (ids: string[], level: PriceLevel) =>
    run(
      () => bulkSetCustomerLevel(ids, level),
      (previous) => () => undoCustomerLevels(previous),
    );

  return (
    <div className="space-y-3">
      <SelectionBar
        selection={selection}
        search={search}
        actions={[{ label: "Change price level…", onSelect: () => setDialogOpen(true) }]}
      />
      {noticeBanner}

      {/* The search bar above always stays in the same place, even with no results,
          so typing in it never loses focus. */}
      {matching.length === 0 ? (
        empty
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full cursor-default text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-4 py-2.5">
                    <SelectAllCheckbox selection={selection} noun={plural} />
                  </th>
                  {headers}
                  <th className="hidden px-4 py-2.5 uppercase md:table-cell">Price level</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} {...selection.rowProps(c.id)}>
                    <td className="px-4 py-3">
                      <Checkbox
                        checked={selection.isSelected(c.id)}
                        onChange={(on) => selection.toggle(c.id, on)}
                        label={`Select ${c.name}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                      {/* On phones the type and level dropdown sit under the name instead of their own columns. */}
                      <p className="text-xs text-slate-500 md:hidden">{c.typeLabel}</p>
                      <div className="mt-2 md:hidden">
                        <LevelSelect
                          value={c.level}
                          onChange={(level) => setRowChange({ customer: c, level })}
                          label={`Price level for ${c.name}`}
                        />
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-700 md:table-cell">{c.typeLabel}</td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      <LevelBadge level={c.level} showDiscount />
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      {/* Always shows the saved level: picking another only asks "Are you sure?",
                          so cancelling leaves it as it was. */}
                      <LevelSelect
                        value={c.level}
                        onChange={(level) => setRowChange({ customer: c, level })}
                        label={`Price level for ${c.name}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {footer}
        </div>
      )}

      {dialogOpen && (
        <ChangeLevelDialog
          customers={matching.filter((c) => selection.isSelected(c.id))}
          pending={pending}
          onCancel={() => setDialogOpen(false)}
          onConfirm={changeLevel}
        />
      )}
      {rowChange && (
        <Modal title="Are you sure you want to change prices?" onCancel={() => setRowChange(null)}>
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">{rowChange.customer.name}</span> will move from{" "}
            {titleCase(rowChange.customer.level)} ({LEVEL_DISCOUNT_PERCENT[rowChange.customer.level]}% off) to{" "}
            <span className="font-medium text-slate-900">
              {titleCase(rowChange.level)} ({LEVEL_DISCOUNT_PERCENT[rowChange.level]}% off)
            </span>
            . Their prices change straight away.
          </p>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              autoFocus
              disabled={pending}
              onClick={() => changeLevel([rowChange.customer.id], rowChange.level)}
              className={primaryButton}
            >
              {pending ? "Saving…" : `Yes, change to ${titleCase(rowChange.level)}`}
            </button>
            <button type="button" onClick={() => setRowChange(null)} className={secondaryButton}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Pick a level, then see who will move to it and who's already on it.
function ChangeLevelDialog({
  customers,
  pending,
  onCancel,
  onConfirm,
}: {
  customers: CustomerRow[];
  pending: boolean;
  onCancel: () => void;
  onConfirm: (ids: string[], level: PriceLevel) => void;
}) {
  const [level, setLevel] = useState<PriceLevel | null>(null);
  const changing = level ? customers.filter((c) => c.level !== level) : [];
  const already = level ? customers.filter((c) => c.level === level) : [];

  return (
    <Modal title={`Change price level for ${plural(customers.length)}`} onCancel={onCancel}>
      <fieldset>
        <legend className="text-sm font-medium text-slate-700">New price level</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {LEVELS.map((l) => (
            <label
              key={l}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-3 py-2.5 text-sm ${
                level === l ? "border-navy-600 bg-navy-50 ring-2 ring-navy-100" : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="level"
                value={l}
                checked={level === l}
                onChange={() => setLevel(l)}
                className="sr-only"
              />
              <span className="font-semibold text-slate-900">{titleCase(l)}</span>
              <span className="text-xs text-slate-500">{LEVEL_DISCOUNT_PERCENT[l]}% off list</span>
            </label>
          ))}
        </div>
      </fieldset>

      {level && changing.length > 0 && (
        <ItemList
          heading="Will change"
          items={changing.map((c) => ({
            id: c.id,
            title: <span className="font-medium text-slate-900">{c.name}</span>,
            note: (
              <span className="text-brand-700">
                {titleCase(c.level)} → {titleCase(level)}
              </span>
            ),
          }))}
        />
      )}
      {level && changing.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">
          Nothing to change: every selected customer is already {titleCase(level)}.
        </p>
      )}
      {level && already.length > 0 && changing.length > 0 && (
        <ItemList
          heading={`Already ${titleCase(level)}`}
          items={already.map((c) => ({
            id: c.id,
            title: <span className="font-medium text-slate-900">{c.name}</span>,
            note: <span className="text-slate-400">no change</span>,
          }))}
        />
      )}

      {level && changing.length > 0 && (
        <p className="mt-5 font-medium text-slate-900">
          Are you sure you want to change prices?{" "}
          <span className="font-normal text-slate-600">The new prices apply straight away.</span>
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={pending || !level || changing.length === 0}
          onClick={() => level && onConfirm(changing.map((c) => c.id), level)}
          className={primaryButton}
        >
          {pending
            ? "Saving…"
            : level
              ? `Move ${plural(changing.length)} to ${titleCase(level)}`
              : "Choose a level"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}
