import "server-only";
import type { SortDir } from "./table-params";
import type { ParsedPart } from "./parts-csv";

// TEMPORARY: starting parts kept in code (and uploads kept in memory) until the
// database is added, so everything resets when the server restarts.
// Based on the sample in the brief, plus extra rows. Two sample rows are left out
// on purpose because they're bad data the upload skips:
//   EXH-7710 has no list price; BRK-1042 appears twice at different prices
//   (we keep the first, 48.50, here).
// The sample's rows are dated as a recent upload; the extra rows as an earlier one.
// Two parts start unpublished so the publish/unpublish actions have something to show.

export type Part = {
  partNumber: string;
  description: string;
  listPriceCents: number;
  stock: number;
  uploadedAt: string; // date of the CSV upload this part came from, YYYY-MM-DD
  published: boolean; // unpublished parts are hidden from customers
};

const parts: Part[] = [
  { partNumber: "BRK-1042", description: "Front brake pads Ford Focus 2015-2018", listPriceCents: 4850, stock: 22, uploadedAt: "2026-12-15", published: true },
  { partNumber: "BRK-1043", description: "Rear brake pads Ford Focus 2015-2018", listPriceCents: 3990, stock: 14, uploadedAt: "2026-12-01", published: true },
  { partNumber: "BRK-2210", description: "Front brake discs (pair) VW Golf Mk7", listPriceCents: 8900, stock: 8, uploadedAt: "2026-12-01", published: true },
  { partNumber: "FLT-0310", description: "Oil filter VW 1.6 TDI", listPriceCents: 995, stock: 140, uploadedAt: "2026-12-15", published: true },
  { partNumber: "FLT-0420", description: "Air filter Toyota Yaris 2011-2020", listPriceCents: 1240, stock: 35, uploadedAt: "2026-12-01", published: true },
  { partNumber: "FLT-0515", description: "Cabin pollen filter Skoda Octavia 2013-2020", listPriceCents: 1175, stock: 0, uploadedAt: "2026-12-01", published: true },
  { partNumber: "FLT-0611", description: "Fuel filter Ford Transit 2.2 TDCi", listPriceCents: 2460, stock: 18, uploadedAt: "2026-12-01", published: true },
  { partNumber: "BAT-0075", description: "075 car battery 12V 60Ah", listPriceCents: 11200, stock: 6, uploadedAt: "2026-12-15", published: true },
  { partNumber: "BAT-0096", description: "096 car battery 12V 70Ah", listPriceCents: 12800, stock: 4, uploadedAt: "2026-12-01", published: true },
  { partNumber: "WPR-2400", description: "Wiper blade 24 inch", listPriceCents: 1420, stock: 0, uploadedAt: "2026-12-15", published: true },
  { partNumber: "WPR-1800", description: "Wiper blade 18 inch", listPriceCents: 1190, stock: 26, uploadedAt: "2026-12-01", published: true },
  { partNumber: "CLT-5531", description: "Clutch kit Toyota Corolla 2009-2013", listPriceCents: 26500, stock: 3, uploadedAt: "2026-12-15", published: true },
  { partNumber: "CLT-5620", description: "Clutch kit VW Golf 1.6 TDI 2009-2012", listPriceCents: 28900, stock: 0, uploadedAt: "2026-12-01", published: false },
  { partNumber: "EXH-7700", description: "Exhaust clamp 45mm", listPriceCents: 580, stock: 30, uploadedAt: "2026-12-01", published: true },
  { partNumber: "SPK-1100", description: "Spark plug NGK iridium", listPriceCents: 940, stock: 200, uploadedAt: "2026-12-01", published: true },
  { partNumber: "BLB-0055", description: "H7 headlight bulb 55W", listPriceCents: 650, stock: 75, uploadedAt: "2026-12-01", published: true },
  { partNumber: "OIL-5W30", description: "Engine oil 5W-30 fully synthetic 5L", listPriceCents: 4200, stock: 48, uploadedAt: "2026-12-01", published: true },
  { partNumber: "TMB-3301", description: "Timing belt kit Ford 1.6 Duratec", listPriceCents: 14500, stock: 2, uploadedAt: "2026-12-01", published: true },
  { partNumber: "SHK-4410", description: "Front shock absorber Nissan Qashqai 2014-2021", listPriceCents: 7630, stock: 5, uploadedAt: "2026-12-01", published: true },
  { partNumber: "ALT-9020", description: "Alternator Renault Megane 1.5 dCi", listPriceCents: 31000, stock: 1, uploadedAt: "2026-12-01", published: false },
];

export function listParts(): Part[] {
  return parts;
}

// Bulk changes for staff. TEMPORARY: kept in memory until the database is added,
// so they reset when the server restarts. Callers must check the person is staff
// (see app/actions/products.ts). Each returns how many parts were actually changed.

export function setPartsPublished(partNumbers: string[], published: boolean): number {
  const wanted = new Set(partNumbers);
  let changed = 0;
  for (const part of parts) {
    if (wanted.has(part.partNumber) && part.published !== published) {
      part.published = published;
      changed++;
    }
  }
  return changed;
}

export function addStock(partNumbers: string[], amount: number): number {
  const wanted = new Set(partNumbers);
  let changed = 0;
  for (const part of parts) {
    if (wanted.has(part.partNumber)) {
      part.stock += amount;
      changed++;
    }
  }
  return changed;
}

// Saves the good rows from an uploaded CSV (see lib/parts-csv.ts). A part already
// listed gets the new description, price and stock and keeps its published status;
// a new part is added hidden, so staff can check it before customers see it.
// Parts missing from the file are left alone.
export function importParts(rows: ParsedPart[], uploadedAt: string): { added: number; updated: number } {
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
  lastUpload = rows.map((row) => existing.get(row.partNumber)?.partNumber ?? row.partNumber);
  return { added, updated };
}

// Part numbers in the most recent upload, for the "Publish recent upload" button.
let lastUpload: string[] = [];
export function lastUploadPartNumbers(): string[] {
  return lastUpload;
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
  const visible = includeUnpublished ? parts : parts.filter((part) => part.published);
  const words = query.split(/\s+/).map(normalise).filter(Boolean);
  if (words.length === 0) return visible;

  return visible.filter((part) => {
    const searchable = normalise(part.partNumber + part.description);
    return words.every((word) => searchable.includes(word));
  });
}
