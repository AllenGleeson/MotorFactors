import type { SortDir } from "./table-params";
import type { ParsedPart } from "./parts-csv";
import { getDb, saveDb } from "./demo-db";

// The parts list. The starting parts are in lib/seed-data.ts; changes are kept in
// this browser (lib/demo-db.ts) because GitHub Pages has no server or database.

export type Part = {
  partNumber: string;
  description: string;
  listPriceCents: number;
  stock: number;
  uploadedAt: string; // date of the CSV upload this part came from, YYYY-MM-DD
  published: boolean; // unpublished parts are hidden from customers
};


export function listParts(): Part[] {
  return getDb().parts;
}

// Bulk changes for staff, saved in this browser. Callers must check the person is
// staff (see app/actions/products.ts). Each returns how many parts were actually changed.

export function setPartsPublished(partNumbers: string[], published: boolean): number {
  const wanted = new Set(partNumbers);
  let changed = 0;
  for (const part of getDb().parts) {
    if (wanted.has(part.partNumber) && part.published !== published) {
      part.published = published;
      changed++;
    }
  }
  saveDb();
  return changed;
}

export function addStock(partNumbers: string[], amount: number): number {
  const wanted = new Set(partNumbers);
  let changed = 0;
  for (const part of getDb().parts) {
    if (wanted.has(part.partNumber)) {
      part.stock += amount;
      changed++;
    }
  }
  saveDb();
  return changed;
}

// Saves the good rows from an uploaded CSV (see lib/parts-csv.ts). A part already
// listed gets the new description, price and stock and keeps its published status;
// a new part is added hidden, so staff can check it before customers see it.
// Parts missing from the file are left alone.
export function importParts(rows: ParsedPart[], uploadedAt: string): { added: number; updated: number } {
  const db = getDb();
  const parts = db.parts;
  const existing = new Map(parts.map((part) => [part.partNumber.toUpperCase(), part]));
  let added = 0;
  let updated = 0;
  for (const row of rows) {
    const part = existing.get(row.partNumber);
    if (part) {
      Object.assign(part, row, { partNumber: part.partNumber, uploadedAt });
      updated++;
    } else {
      parts.push({ ...row, uploadedAt, published: false });
      added++;
    }
  }
  db.lastUpload = rows.map((row) => existing.get(row.partNumber)?.partNumber ?? row.partNumber);
  saveDb();
  return { added, updated };
}

// Part numbers in the most recent upload, for the "Publish recent upload" button.
export function lastUploadPartNumbers(): string[] {
  return getDb().lastUpload;
}

export type PricedPart = Part & { yourPriceCents: number };

// Columns each table can be sorted by.
// Customers: "price" is their own price. There's no separate list-price sort for them:
// every customer gets a flat % off, so list price would give the same order.
export const CUSTOMER_SORT_KEYS = ["part", "description", "price", "stock"] as const;
// Staff see the raw CSV columns plus the upload date.
export const STAFF_SORT_KEYS = ["part", "description", "list", "stock", "uploaded", "published"] as const;
export type PartSortKey = (typeof CUSTOMER_SORT_KEYS)[number] | (typeof STAFF_SORT_KEYS)[number];

// A part, possibly with a customer price worked out (staff rows don't have one).
type SortablePart = Part & { yourPriceCents?: number };

const compareText = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });

const COMPARERS: Record<PartSortKey, (a: SortablePart, b: SortablePart) => number> = {
  part: (a, b) => compareText(a.partNumber, b.partNumber),
  description: (a, b) => compareText(a.description, b.description),
  list: (a, b) => a.listPriceCents - b.listPriceCents,
  price: (a, b) => (a.yourPriceCents ?? a.listPriceCents) - (b.yourPriceCents ?? b.listPriceCents),
  stock: (a, b) => a.stock - b.stock,
  uploaded: (a, b) => a.uploadedAt.localeCompare(b.uploadedAt), // YYYY-MM-DD sorts as text
  published: (a, b) => Number(a.published) - Number(b.published),
};

function isPartSortKey(key: string): key is PartSortKey {
  return key in COMPARERS;
}

// Returns a new sorted array (doesn't change the original). Ties fall back to
// part number so the order is always the same between page loads.
export function sortParts<T extends SortablePart>(rows: T[], sort: string | undefined, dir: SortDir): T[] {
  if (!sort || !isPartSortKey(sort)) return rows;
  const compare = COMPARERS[sort];
  const sign = dir === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => sign * compare(a, b) || COMPARERS.part(a, b));
}

// Lowercase and drop anything that isn't a letter or number,
// so "brk1042", "BRK 1042" and "BRK-1042" all match.
function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Every word in the query must appear in the part number or description.
// An empty query returns all parts.
export function searchParts(query: string, { includeUnpublished = false } = {}): Part[] {
  // Safe by default: only staff pages pass includeUnpublished, so a customer can
  // never see an unpublished part, whatever they search for.
  const parts = getDb().parts;
  const visible = includeUnpublished ? parts : parts.filter((part) => part.published);
  const words = query.split(/\s+/).map(normalise).filter(Boolean);
  if (words.length === 0) return visible;

  return visible.filter((part) => {
    const searchable = normalise(part.partNumber + part.description);
    return words.every((word) => searchable.includes(word));
  });
}
