"use client";

import { useState, type ReactNode } from "react";
import { bulkAddStock, bulkSetPublished } from "@/app/actions/products";
import { formatEuro } from "@/lib/pricing";
import { formatDate } from "@/lib/dates";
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

export type StaffPartRow = {
  partNumber: string;
  description: string;
  listPriceCents: number;
  stock: number;
  uploadedAt: string;
  published: boolean;
};

// Just enough about every part that matches the search (on all pages) to power
// "select all" and the confirm dialogs.
export type MatchingPart = Pick<StaffPartRow, "partNumber" | "description" | "stock" | "published">;

type Dialog = { kind: "publish"; published: boolean } | { kind: "stock" } | null;

const plural = (n: number) => `${n} part${n === 1 ? "" : "s"}`;

export function BulkProductsTable({
  rows,
  matching,
  headers,
  footer,
  search,
  empty,
  recentUpload,
}: {
  rows: StaffPartRow[]; // the current page
  matching: MatchingPart[]; // every part matching the search, across all pages
  headers: ReactNode; // the sortable <th> cells, rendered on the server
  footer: ReactNode; // "Showing…" + page links, rendered on the server
  search: ReactNode; // the search bar, shown beside the Actions button
  empty: ReactNode; // shown instead of the table when nothing matches the search
  recentUpload: string[]; // part numbers in the most recent CSV upload
}) {
  const selection = useRowSelection(matching.map((p) => p.partNumber));
  const [dialog, setDialog] = useState<Dialog>(null);
  const { pending, run, noticeBanner } = useBulkRunner(selection, () => setDialog(null));
  const selectedParts = matching.filter((p) => selection.isSelected(p.partNumber));

  // "Publish recent upload": shown while any part from the last upload is still hidden.
  // It ticks every part from that upload (that the search shows) and opens the Publish
  // dialog, which lists the hidden ones under "Will change" and the rest as "Already published".
  const inRecentUpload = new Set(recentUpload);
  const recentParts = matching.filter((p) => inRecentUpload.has(p.partNumber));
  const recentHidden = recentParts.filter((p) => !p.published).length;
  const publishRecent = () => {
    selection.select(recentParts.map((p) => p.partNumber));
    setDialog({ kind: "publish", published: true });
  };

  return (
    <div className="space-y-3">
      <SelectionBar
        selection={selection}
        search={search}
        extra={
          recentHidden > 0 && (
            <button
              type="button"
              onClick={publishRecent}
              className="cursor-pointer rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold whitespace-nowrap text-navy-950 hover:bg-brand-400"
            >
              Publish recent upload ({recentHidden})
            </button>
          )
        }
        actions={[
          { label: "Add stock…", onSelect: () => setDialog({ kind: "stock" }) },
          "separator",
          { label: "Publish", onSelect: () => setDialog({ kind: "publish", published: true }) },
          { label: "Unpublish", onSelect: () => setDialog({ kind: "publish", published: false }) },
        ]}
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
                </tr>
              </thead>
              <tbody>
                {rows.map((part) => (
                  <tr key={part.partNumber} {...selection.rowProps(part.partNumber)}>
                    <td className="px-4 py-2">
                      <Checkbox
                        checked={selection.isSelected(part.partNumber)}
                        onChange={(on) => selection.toggle(part.partNumber, on)}
                        label={`Select ${part.partNumber}`}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <span className="font-mono text-[13px] font-medium whitespace-nowrap text-navy-800">{part.partNumber}</span>
                      {/* On phones the description and status sit under the part number instead of their own columns. */}
                      <span className="mt-0.5 block text-slate-700 md:hidden">{part.description}</span>
                      <span className="mt-1 block md:hidden">
                        <PublishedPill published={part.published} />
                      </span>
                    </td>
                    <td className="hidden px-4 py-2 text-slate-700 md:table-cell">{part.description}</td>
                    <td className="px-4 py-2 text-right whitespace-nowrap tabular-nums">
                      {formatEuro(part.listPriceCents)}
                    </td>
                    <td
                      className={`px-4 py-2 text-right tabular-nums ${part.stock === 0 ? "font-medium text-red-600" : "text-slate-700"}`}
                    >
                      {part.stock}
                    </td>
                    <td className="hidden px-4 py-2 whitespace-nowrap text-slate-500 md:table-cell">{formatDate(part.uploadedAt)}</td>
                    <td className="hidden px-4 py-2 md:table-cell">
                      <PublishedPill published={part.published} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {footer}
        </div>
      )}

      {dialog?.kind === "publish" && (
        <PublishDialog
          published={dialog.published}
          parts={selectedParts}
          pending={pending}
          onCancel={() => setDialog(null)}
          onConfirm={(ids) => run(() => bulkSetPublished(ids, dialog.published))}
        />
      )}
      {dialog?.kind === "stock" && (
        <AddStockDialog
          parts={selectedParts}
          pending={pending}
          onCancel={() => setDialog(null)}
          onConfirm={(amount) => run(() => bulkAddStock(selection.selected, amount))}
        />
      )}
    </div>
  );
}

function PublishedPill({ published }: { published: boolean }) {
  return published ? (
    <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 ring-inset">
      Published
    </span>
  ) : (
    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-300 ring-inset">
      Hidden
    </span>
  );
}

const partTitle = (p: MatchingPart) => <span className="font-mono text-[13px] font-medium text-navy-800">{p.partNumber}</span>;

// Lists which parts will change and which are already in that state, like the barron-sports admin.
function PublishDialog({
  published,
  parts,
  pending,
  onCancel,
  onConfirm,
}: {
  published: boolean;
  parts: MatchingPart[];
  pending: boolean;
  onCancel: () => void;
  onConfirm: (ids: string[]) => void;
}) {
  const changing = parts.filter((p) => p.published !== published);
  const already = parts.filter((p) => p.published === published);
  const verb = published ? "Publish" : "Unpublish";
  const state = published ? "published" : "hidden";

  return (
    <Modal title={`${verb} ${plural(changing.length)}`} onCancel={onCancel}>
      <p className="text-sm text-slate-600">
        {published
          ? "Published parts show up for customers in their price list."
          : "Hidden parts disappear from customers' price lists straight away. Staff can still see them here."}
      </p>
      {changing.length > 0 ? (
        <ItemList
          heading="Will change"
          items={changing.map((p) => ({
            id: p.partNumber,
            title: partTitle(p),
            subtitle: p.description,
            note: <span className="text-brand-700">→ {state}</span>,
          }))}
        />
      ) : (
        <p className="mt-4 text-sm text-slate-500">Nothing to change: every selected part is already {state}.</p>
      )}
      {already.length > 0 && (
        <ItemList
          heading={`Already ${state}`}
          items={already.map((p) => ({
            id: p.partNumber,
            title: partTitle(p),
            subtitle: p.description,
            note: <span className="text-slate-400">no change</span>,
          }))}
        />
      )}
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          disabled={pending || changing.length === 0}
          onClick={() => onConfirm(changing.map((p) => p.partNumber))}
          className={primaryButton}
        >
          {pending ? "Saving…" : `${verb} ${plural(changing.length)}`}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}

function AddStockDialog({
  parts,
  pending,
  onCancel,
  onConfirm,
}: {
  parts: MatchingPart[];
  pending: boolean;
  onCancel: () => void;
  onConfirm: (amount: number) => void;
}) {
  const [raw, setRaw] = useState("");
  const amount = Number(raw);
  const valid = /^\d+$/.test(raw.trim()) && amount >= 1 && amount <= 10_000;

  return (
    <Modal title={`Add stock to ${plural(parts.length)}`} onCancel={onCancel}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onConfirm(amount);
        }}
      >
        <label htmlFor="stock-amount" className="block text-sm font-medium text-slate-700">
          How many to add to each part?
        </label>
        <input
          id="stock-amount"
          type="number"
          inputMode="numeric"
          min={1}
          max={10_000}
          step={1}
          autoFocus
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          className="mt-1.5 w-40 rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-navy-600 focus:ring-4 focus:ring-navy-100 focus:outline-none"
        />
        {raw && !valid && <p className="mt-1 text-xs text-red-600">Enter a whole number from 1 to 10,000.</p>}

        <ItemList
          heading="New stock"
          items={parts.map((p) => ({
            id: p.partNumber,
            title: partTitle(p),
            subtitle: p.description,
            note: (
              <span className="text-slate-500 tabular-nums">
                {p.stock} {valid && <span className="font-medium text-emerald-700">→ {p.stock + amount}</span>}
              </span>
            ),
          }))}
        />

        <div className="mt-6 flex gap-2">
          <button type="submit" disabled={pending || !valid} className={primaryButton}>
            {pending ? "Saving…" : valid ? `Add ${amount} to ${plural(parts.length)}` : "Add stock"}
          </button>
          <button type="button" onClick={onCancel} className={secondaryButton}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
