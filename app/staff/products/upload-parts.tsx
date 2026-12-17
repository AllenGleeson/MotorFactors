"use client";

import { useState, useTransition, type DragEvent } from "react";
import { importPartRows, type UploadResult } from "@/app/actions/products";
import { checkPartRows, CSV_HEADINGS, MAX_CSV_BYTES, readPartsCsv, type CsvRow } from "@/lib/parts-csv";
import { Modal, primaryButton, secondaryButton } from "@/app/ui/bulk";

// "Upload parts" button. Opens a popup where staff drop a CSV (or click to pick one).
// If some rows have problems, staff can fix or delete them before uploading the rest.
// Afterwards it shows what was added, updated and left out.
export function UploadPartsButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${primaryButton} flex items-center gap-2`}>
        <UploadIcon />
        Upload parts
      </button>
      {open && <UploadDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function UploadDialog({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<Extract<UploadResult, { ok: true }> | null>(null);
  const [review, setReview] = useState<CsvRow[] | null>(null); // the file's rows, when some need fixing
  const [pending, startTransition] = useTransition();

  // Quick checks here so staff hear straight away; the server checks again.
  function choose(picked: File | undefined) {
    if (!picked) return;
    if (!picked.name.toLowerCase().endsWith(".csv")) {
      setFile(null);
      setError(`"${picked.name}" isn't a CSV file. Choose a file ending in .csv.`);
    } else if (picked.size > MAX_CSV_BYTES) {
      setFile(null);
      setError("That file is too big. The limit is 1 MB.");
    } else {
      setFile(picked);
      setError(null);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    choose(e.dataTransfer.files[0]);
  }

  function send(rows: CsvRow[]) {
    startTransition(async () => {
      const res = await importPartRows(rows).catch(() => ({ ok: false as const, error: "The upload failed. Please try again." }));
      if (res.ok) setResult(res);
      else setError(res.error);
    });
  }

  // Read the file here in the browser. If every row is fine, upload straight away;
  // otherwise show the rows with problems so staff can fix or delete them.
  async function upload() {
    if (!file) return;
    const read = readPartsCsv(await file.text());
    if (!read.ok) return setError(read.error);
    if (checkPartRows(read.rows).every((row) => row.part)) send(read.rows);
    else setReview(read.rows);
  }

  if (result) return <UploadReport result={result} onClose={onClose} />;
  if (review) {
    return (
      <ReviewRows
        initialRows={review}
        pending={pending}
        error={error}
        onBack={() => {
          setReview(null);
          setError(null);
        }}
        onUpload={send}
      />
    );
  }

  return (
    <Modal title="Upload parts" onCancel={pending ? () => {} : onClose}>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragging ? "border-brand-400 bg-brand-50" : "border-slate-300 hover:border-navy-400 hover:bg-slate-50"
        }`}
      >
        <UploadIcon className="size-8 text-navy-400" />
        {file ? (
          <>
            <span className="text-sm font-medium text-slate-900">{file.name}</span>
            <span className="text-xs text-slate-500">
              {formatSize(file.size)} · <span className="text-navy-700 underline">choose a different file</span>
            </span>
          </>
        ) : (
          <>
            <span className="text-sm font-medium text-slate-900">Drag a CSV file here</span>
            <span className="text-xs text-slate-500">
              or <span className="text-navy-700 underline">click to choose one</span> · up to 1 MB
            </span>
          </>
        )}
        <input
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = ""; // so picking the same file again still triggers a change
          }}
        />
      </label>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-4 space-y-2 text-sm text-slate-600">
        <p>The first line must be these headings, with one part per line after it:</p>
        <pre className="overflow-x-auto rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-800">
          {CSV_HEADINGS.join(",")}
          {"\n"}BRK-1042,Front brake pads Ford Focus 2015-2018,48.50,22
        </pre>
        <p className="text-xs text-slate-500">
          List prices are in euro, ex VAT. Parts already listed are updated; new parts are added hidden until you publish
          them. If any rows have problems, you can fix or delete them before uploading.
        </p>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onClose} disabled={pending} className={secondaryButton}>
          Cancel
        </button>
        <button type="button" onClick={upload} disabled={!file || pending} className={primaryButton}>
          {pending ? "Uploading…" : "Upload"}
        </button>
      </div>
    </Modal>
  );
}

function UploadReport({ result, onClose }: { result: Extract<UploadResult, { ok: true }>; onClose: () => void }) {
  const { added, updated, skipped } = result;
  const parts = (n: number) => `${n} part${n === 1 ? "" : "s"}`;

  return (
    <Modal title={added + updated > 0 ? "Upload complete" : "Nothing was imported"} onCancel={onClose}>
      <ul className="space-y-1 text-sm text-slate-700">
        <li>
          <span className="font-medium text-slate-900">{parts(added)}</span> added
        </li>
        <li>
          <span className="font-medium text-slate-900">{parts(updated)}</span> updated
        </li>
        {skipped.length > 0 && (
          <li>
            <span className="font-medium text-red-700">
              {skipped.length} row{skipped.length === 1 ? "" : "s"}
            </span>{" "}
            left out
          </li>
        )}
      </ul>

      {added > 0 && (
        <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900">
          New parts are hidden from customers until you publish them. Use{" "}
          <span className="font-medium">Publish recent upload</span> beside the Actions button.
        </p>
      )}

      {skipped.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-slate-600">These rows still had problems, so they weren&apos;t uploaded:</p>
          <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 text-sm">
            {skipped.map((row) => (
              <li key={row.line} className="px-3 py-2">
                <span className="font-medium text-slate-900">
                  Line {row.line}
                  {row.partNumber && <span className="font-mono"> · {row.partNumber}</span>}
                </span>
                <span className="block text-slate-600">{row.reasons.join(". ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onClose} className={primaryButton}>
          Done
        </button>
      </div>
    </Modal>
  );
}

const FIELDS = [
  { label: "Part no.", className: "sm:w-32", mono: true },
  { label: "Description", className: "sm:flex-1", mono: false },
  { label: "List price", className: "sm:w-24", mono: false },
  { label: "Stock", className: "sm:w-20", mono: false },
] as const;

// The four boxes for a row. A row with too many values is usually a description with
// a comma in it that wasn't in quotes, so the extra pieces are joined back into the
// description. It's only a suggestion: the row stays marked as a problem until edited.
function fieldsFor(values: string[]): string[] {
  if (values.length > FIELDS.length) return [values[0], values.slice(1, -2).join(","), values.at(-2)!, values.at(-1)!];
  return FIELDS.map((_, i) => values[i] ?? "");
}

// Shows the rows that had problems, each with its values in boxes to fix and a
// Delete button. Problems are re-checked as staff type. Upload sends every row;
// any still with problems are left out (the server checks them all again).
function ReviewRows({
  initialRows,
  pending,
  error,
  onBack,
  onUpload,
}: {
  initialRows: CsvRow[];
  pending: boolean;
  error: string | null;
  onBack: () => void;
  onUpload: (rows: CsvRow[]) => void;
}) {
  const [rows, setRows] = useState(initialRows);
  // The rows to show: the ones that had problems when the file was read. They stay
  // in the list once fixed (marked "Fixed") so nothing jumps around while typing.
  const [shownLines] = useState(() => new Set(checkPartRows(initialRows).filter((r) => !r.part).map((r) => r.line)));
  const [original] = useState(() => new Map(initialRows.map((r) => [r.line, r.values])));

  const checked = checkPartRows(rows);
  const ready = checked.filter((r) => r.part).length;
  const stillBad = checked.length - ready;
  const shown = checked.filter((r) => shownLines.has(r.line));

  const edit = (line: number, field: number, value: string) =>
    setRows((current) =>
      current.map((row) =>
        row.line === line
          ? { line, values: fieldsFor(row.values).map((v, i) => (i === field ? value : v)) }
          : row,
      ),
    );
  const remove = (line: number) => setRows((current) => current.filter((row) => row.line !== line));

  return (
    // Clicking outside or pressing Escape doesn't close this step, so edits aren't lost by accident.
    <Modal title="Some rows need fixing" onCancel={() => {}} wide>
      <p className="text-sm text-slate-600">
        <span className="font-medium text-slate-900">{ready}</span> of {rows.length} row{rows.length === 1 ? " is" : "s are"} ready to
        upload. Fix the rows below or delete them. Rows still with problems are left out when you upload.
      </p>

      <ul className="mt-4 max-h-[55vh] space-y-3 overflow-y-auto pr-1">
        {shown.map((row) => {
          const fixed = row.reasons.length === 0;
          const before = original.get(row.line) ?? [];
          return (
            <li
              key={row.line}
              className={`rounded-xl border p-3 ${fixed ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/40"}`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-slate-900">
                  Line {row.line}
                  {fixed ? (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">Fixed</span>
                  ) : (
                    <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
                      {row.reasons.length} problem{row.reasons.length === 1 ? "" : "s"}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => remove(row.line)}
                  aria-label={`Delete line ${row.line}`}
                  className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-sm text-red-700 hover:bg-red-100"
                >
                  <TrashIcon />
                  Delete
                </button>
              </div>

              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                {FIELDS.map((field, i) => (
                  <label key={field.label} className={`block ${field.className}`}>
                    <span className="text-xs text-slate-500">{field.label}</span>
                    <input
                      value={fieldsFor(row.values)[i]}
                      onChange={(e) => edit(row.line, i, e.target.value)}
                      className={`mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-100 focus:outline-none ${
                        field.mono ? "font-mono" : ""
                      }`}
                    />
                  </label>
                ))}
              </div>

              {before.length !== FIELDS.length && (
                <p className="mt-2 text-xs text-slate-500">
                  Original line: <span className="font-mono text-slate-700">{before.join(",")}</span>
                </p>
              )}
              {!fixed && (
                <ul className="mt-2 list-disc pl-5 text-sm text-red-700">
                  {row.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
        {shown.length === 0 && <li className="text-sm text-slate-500">All the rows with problems were deleted.</li>}
      </ul>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        {stillBad > 0 && (
          <p className="mr-auto text-sm text-red-700">
            {stillBad} row{stillBad === 1 ? "" : "s"} with problems will be left out.
          </p>
        )}
        <button type="button" onClick={onBack} disabled={pending} className={secondaryButton}>
          Back
        </button>
        <button type="button" onClick={() => onUpload(rows)} disabled={pending || ready === 0} className={primaryButton}>
          {pending ? "Uploading…" : `Upload ${ready} part${ready === 1 ? "" : "s"}`}
        </button>
      </div>
    </Modal>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-4" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

function formatSize(bytes: number): string {
  return bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`;
}

function UploadIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}
