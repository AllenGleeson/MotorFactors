"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import { addStock, importParts, setPartsPublished } from "@/lib/parts";
import { checkPartRows, MAX_CSV_ROWS, type CsvRow, type SkippedRow } from "@/lib/parts-csv";
import type { BulkResult } from "@/lib/bulk-result";

export type UploadResult =
  | { ok: true; added: number; updated: number; skipped: SkippedRow[] }
  | { ok: false; error: string };

// Staff upload parts from a CSV. The browser reads the file and lets staff fix or
// delete bad rows, then sends the rows here. We check them all again (anyone can
// call this with anything), save the good ones, and report any still bad.
export async function importPartRows(input: unknown): Promise<UploadResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "staff") return { ok: false, error: "Only staff can upload parts." };

  const rows = toCsvRows(input);
  if (!rows) return { ok: false, error: "The upload didn't contain any parts." };

  const checked = checkPartRows(rows);
  const parts = checked.flatMap((row) => (row.part ? [row.part] : []));
  if (parts.length === 0) return { ok: false, error: "None of the rows could be uploaded. Fix or delete the rows with problems." };

  const today = new Date().toISOString().slice(0, 10);
  const { added, updated } = importParts(parts, today);
  revalidatePath("/staff/products");
  const skipped = checked.filter((row) => !row.part).map(({ line, partNumber, reasons }) => ({ line, partNumber, reasons }));
  return { ok: true, added, updated, skipped };
}

// Makes sure the rows sent are what the page would send: a list of
// { line, values } with a few short text values each.
function toCsvRows(input: unknown): CsvRow[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_CSV_ROWS) return null;
  const rows: CsvRow[] = [];
  for (const item of input) {
    const { line, values } = (item ?? {}) as { line?: unknown; values?: unknown };
    if (typeof line !== "number" || !Number.isInteger(line) || line < 1) return null;
    if (!Array.isArray(values) || values.length > 20) return null;
    if (!values.every((v) => typeof v === "string" && v.length <= 1000)) return null;
    rows.push({ line, values });
  }
  return rows;
}

const MAX_STOCK_TO_ADD = 10_000;

// Server actions can be called directly with any arguments, not only from our page,
// so check who's calling and what they sent, every time.
async function checkStaffAndIds(partNumbers: unknown): Promise<string[] | BulkResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "staff") return { ok: false, error: "Only staff can change products." };
  if (
    !Array.isArray(partNumbers) ||
    partNumbers.length === 0 ||
    partNumbers.length > 5_000 ||
    !partNumbers.every((id) => typeof id === "string")
  ) {
    return { ok: false, error: "Select at least one part." };
  }
  return partNumbers;
}

const plural = (n: number) => `${n} part${n === 1 ? "" : "s"}`;

export async function bulkSetPublished(partNumbers: unknown, published: unknown): Promise<BulkResult> {
  const ids = await checkStaffAndIds(partNumbers);
  if (!Array.isArray(ids)) return ids;
  if (typeof published !== "boolean") return { ok: false, error: "Choose publish or unpublish." };

  const changed = setPartsPublished(ids, published);
  revalidatePath("/staff/products");
  return { ok: true, message: `${published ? "Published" : "Unpublished"} ${plural(changed)}.` };
}

export async function bulkAddStock(partNumbers: unknown, amount: unknown): Promise<BulkResult> {
  const ids = await checkStaffAndIds(partNumbers);
  if (!Array.isArray(ids)) return ids;
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > MAX_STOCK_TO_ADD) {
    return { ok: false, error: `Enter a whole number from 1 to ${MAX_STOCK_TO_ADD.toLocaleString("en-IE")}.` };
  }

  const changed = addStock(ids, amount);
  revalidatePath("/staff/products");
  return { ok: true, message: `Added ${amount} to the stock of ${plural(changed)}.` };
}
