// Reads and checks a parts CSV uploaded by staff. Pure (no server or database
// code), so it's easy to test on its own.
//
// Expected format (the same as the sample in the brief):
//   part_number,description,list_price,stock
//   BRK-1042,Front brake pads Ford Focus 2015-2018,48.50,22
//
// How bad data is handled:
// - Wrong headings, an empty file or a file that isn't text: the whole file is
//   rejected and nothing changes.
// - A bad row (missing or invalid value): staff can fix or delete it before
//   uploading. Any still bad when they upload are left out; the good rows go in.
// - A part number that appears more than once: every copy counts as bad, because
//   we can't tell which price or stock is the right one.
//
// The file is read in the browser (readPartsCsv) so staff can fix rows there; the
// server checks the rows again (checkPartRows) before saving anything.

export const CSV_HEADINGS = ["part_number", "description", "list_price", "stock"] as const;
export const MAX_CSV_BYTES = 1024 * 1024; // 1 MB, roughly 15,000 parts
export const MAX_CSV_ROWS = 20_000;

const MAX_PART_NUMBER_LENGTH = 50;
const MAX_DESCRIPTION_LENGTH = 200;

export type ParsedPart = {
  partNumber: string;
  description: string;
  listPriceCents: number;
  stock: number;
};

// One row of the file, as text. `line` is its line number in the file, counting
// the headings as line 1, so staff can find it in their spreadsheet.
export type CsvRow = { line: number; values: string[] };

// A row after checking: `part` is set only when there are no problems.
export type CheckedRow = CsvRow & { partNumber: string; reasons: string[]; part: ParsedPart | null };

export type SkippedRow = { line: number; partNumber: string; reasons: string[] };

export type ParseResult =
  | { ok: true; parts: ParsedPart[]; skipped: SkippedRow[] }
  | { ok: false; error: string };

// Splits the file into rows and checks the headings. Doesn't check the rows yet.
export function readPartsCsv(text: string): { ok: true; rows: CsvRow[] } | { ok: false; error: string } {
  if (text.includes("\u0000")) return { ok: false, error: "This doesn't look like a CSV file." };

  const rows = splitCsv(text.replace(/^\uFEFF/, "")).filter((row) => !isBlank(row.values));
  const [header, ...dataRows] = rows;

  const headings = header?.values.map((h) => h.trim().toLowerCase());
  if (!headings || headings.join(",") !== CSV_HEADINGS.join(",")) {
    return { ok: false, error: `The first line must be the headings: ${CSV_HEADINGS.join(",")}` };
  }
  if (dataRows.length === 0) return { ok: false, error: "The file has headings but no parts." };
  if (dataRows.length > MAX_CSV_ROWS) return { ok: false, error: `The file has more than ${MAX_CSV_ROWS.toLocaleString("en-IE")} parts.` };
  return { ok: true, rows: dataRows };
}

// Checks every row, including part numbers used on more than one row.
export function checkPartRows(rows: CsvRow[]): CheckedRow[] {
  const checked = rows.map((row) => checkRow(row.values, row.line));

  const linesByPart = new Map<string, number[]>();
  for (const row of checked) {
    if (!row.partNumber) continue;
    linesByPart.set(row.partNumber, [...(linesByPart.get(row.partNumber) ?? []), row.line]);
  }

  return checked.map((row, i) => {
    const lines = linesByPart.get(row.partNumber) ?? [];
    if (lines.length <= 1) return { ...rows[i], ...row };
    const reasons = [...row.reasons, `In the file more than once (lines ${joinWithAnd(lines)})`];
    return { ...rows[i], ...row, reasons, part: null };
  });
}

// Reads and checks a whole file in one go, splitting the good rows from the bad.
export function parsePartsCsv(text: string): ParseResult {
  const read = readPartsCsv(text);
  if (!read.ok) return read;
  const checked = checkPartRows(read.rows);
  return {
    ok: true,
    parts: checked.flatMap((row) => (row.part ? [row.part] : [])),
    skipped: checked.filter((row) => !row.part).map(({ line, partNumber, reasons }) => ({ line, partNumber, reasons })),
  };
}

function checkRow(values: string[], line: number): Omit<CheckedRow, "values"> {
  const [rawPart = "", rawDescription = "", rawPrice = "", rawStock = ""] = values.map((v) => v.trim());
  // Part numbers are stored in capitals, so "brk-1042" and "BRK-1042" are the same part.
  const partNumber = rawPart.toUpperCase();
  const reasons: string[] = [];

  if (values.length !== CSV_HEADINGS.length) {
    reasons.push(
      values.length > CSV_HEADINGS.length
        ? `Has ${values.length} values instead of ${CSV_HEADINGS.length}. A comma in the description needs the description in "quotes"`
        : `Has ${values.length} values instead of ${CSV_HEADINGS.length}`,
    );
    return { line, partNumber, reasons, part: null };
  }

  if (!partNumber) reasons.push("Missing part number");
  else if (partNumber.length > MAX_PART_NUMBER_LENGTH) reasons.push(`Part number is longer than ${MAX_PART_NUMBER_LENGTH} characters`);

  if (!rawDescription) reasons.push("Missing description");
  else if (rawDescription.length > MAX_DESCRIPTION_LENGTH) reasons.push(`Description is longer than ${MAX_DESCRIPTION_LENGTH} characters`);

  const listPriceCents = parsePriceCents(rawPrice);
  if (!rawPrice) reasons.push("Missing list price");
  else if (listPriceCents === null) reasons.push(`List price "${rawPrice}" isn't a valid amount (e.g. 48.50)`);
  else if (listPriceCents === 0) reasons.push("List price must be more than 0");

  const stock = /^\d+$/.test(rawStock) ? Number(rawStock) : null;
  if (!rawStock) reasons.push("Missing stock");
  else if (stock === null || !Number.isSafeInteger(stock)) reasons.push(`Stock "${rawStock}" isn't a whole number of 0 or more`);

  const part =
    reasons.length === 0 && listPriceCents !== null && stock !== null
      ? { partNumber, description: rawDescription, listPriceCents, stock }
      : null;
  return { line, partNumber, reasons, part };
}

// "48.5" → 4850. Worked out from the text, not with floating point, so no
// rounding errors. Up to 2 decimal places; no currency signs or thousands commas.
export function parsePriceCents(text: string): number | null {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

// Splits CSV text into rows of values. Handles quoted values, so a description
// like "Brake pads, front" (with a comma) or "18"" wiper" (an escaped quote) works.
// Each row remembers the line it started on, for error messages.
function splitCsv(text: string): { line: number; values: string[] }[] {
  const rows: { line: number; values: string[] }[] = [];
  let values: string[] = [];
  let value = "";
  let inQuotes = false;
  let line = 1;
  let rowStartLine = 1;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        if (char === "\n") line++;
        value += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      values.push(value);
      value = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      values.push(value);
      rows.push({ line: rowStartLine, values });
      values = [];
      value = "";
      line++;
      rowStartLine = line;
    } else {
      value += char;
    }
  }
  if (value !== "" || values.length > 0) {
    values.push(value);
    rows.push({ line: rowStartLine, values });
  }
  return rows;
}

function isBlank(values: string[]): boolean {
  return values.every((v) => v.trim() === "");
}

function joinWithAnd(numbers: number[]): string {
  return numbers.length <= 1 ? numbers.join("") : `${numbers.slice(0, -1).join(", ")} and ${numbers.at(-1)}`;
}
