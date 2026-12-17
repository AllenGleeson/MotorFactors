// Uploading parts from a CSV: reading the file, sorting good rows from bad, and
// saving the good ones. Uses the sample files in test-data, the same ones a
// reviewer can upload in the demo.

import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { parsePartsCsv, parsePriceCents, readPartsCsv } from "@/lib/parts-csv";
import { listParts, searchParts } from "@/lib/parts";
import { resetDb } from "@/lib/demo-db";
import { startSession } from "@/lib/session";
import { importPartRows } from "@/app/actions/products";

const testFile = (name: string) => readFileSync(new URL(`../test-data/${name}`, import.meta.url), "utf8");

// What the upload popup sends: the rows of the file, unchanged.
function rowsOf(csv: string) {
  const read = readPartsCsv(csv);
  if (!read.ok) throw new Error(read.error);
  return read.rows;
}

const findPart = (partNumber: string) => listParts().find((p) => p.partNumber === partNumber);

beforeEach(() => {
  resetDb();
  startSession("u1"); // staff
});

describe("reading a parts CSV", () => {
  it("accepts a good file", () => {
    const result = parsePartsCsv(testFile("good-1-brakes-suspension.csv"));
    expect(result.ok && result.parts).toHaveLength(8);
    expect(result.ok && result.skipped).toEqual([]);
  });

  it("rejects the whole file when the headings are wrong", () => {
    const result = parsePartsCsv("part,desc,price,qty\nBRK-1,Pads,10.00,1");
    expect(result).toEqual({ ok: false, error: "The first line must be the headings: part_number,description,list_price,stock" });
  });

  it("rejects a file with headings but no parts", () => {
    expect(parsePartsCsv("part_number,description,list_price,stock\n")).toEqual({
      ok: false,
      error: "The file has headings but no parts.",
    });
  });

  it("keeps the good rows and explains each bad one (missing and invalid values)", () => {
    const result = parsePartsCsv(testFile("bad-1-missing-and-invalid-values.csv"));
    if (!result.ok) throw new Error(result.error);

    expect(result.parts.map((p) => p.partNumber)).toEqual(["EXH-7770", "EXH-7790"]);
    const reasons = Object.fromEntries(result.skipped.map((row) => [row.line, row.reasons]));
    expect(reasons).toEqual({
      2: ["In the file more than once (lines 2 and 9)"],
      3: ["Missing list price"],
      4: ['List price "abc" isn\'t a valid amount (e.g. 48.50)'],
      5: ['Stock "-3" isn\'t a whole number of 0 or more'],
      6: ["Missing part number"],
      7: ["Missing description"],
      9: ["In the file more than once (lines 2 and 9)"],
      10: ['Stock "ten" isn\'t a whole number of 0 or more'],
    });
  });

  it("keeps the good rows and explains each bad one (formatting mistakes)", () => {
    const result = parsePartsCsv(testFile("bad-2-formatting-mistakes.csv"));
    if (!result.ok) throw new Error(result.error);

    // A blank line is ignored, a lower-case part number is stored in capitals, and
    // a quoted description may contain a comma.
    expect(result.parts.map((p) => p.partNumber)).toEqual(["FLT-0700", "FLT-0770", "FLT-0780"]);
    expect(result.parts[2].description).toBe("Fuel filter Ford Transit 2.0, 2014-2019");
    expect(result.skipped.map((row) => row.partNumber)).toEqual([
      "FLT-0710", "FLT-0720", "FLT-0730", "FLT-0740", "FLT-0750", "FLT-0760",
    ]);
    expect(result.skipped[0].reasons[0]).toMatch(/^Has 5 values instead of 4\. A comma in the description/);
  });

  it("reads prices as whole cents, without rounding errors", () => {
    expect(parsePriceCents("48.50")).toBe(4850);
    expect(parsePriceCents("48.5")).toBe(4850);
    expect(parsePriceCents("0.07")).toBe(7);
    expect(parsePriceCents("1,200.00")).toBeNull();
    expect(parsePriceCents("€22.50")).toBeNull();
    expect(parsePriceCents("9.999")).toBeNull();
  });
});

describe("uploading parts", () => {
  it("adds new parts hidden from customers until staff publish them", async () => {
    const result = await importPartRows(rowsOf(testFile("good-1-brakes-suspension.csv")));

    expect(result).toEqual({ ok: true, added: 8, updated: 0, skipped: [] });
    expect(findPart("BRK-3101")).toMatchObject({ listPriceCents: 5400, stock: 10, published: false });
    expect(searchParts("BRK-3101")).toEqual([]); // what customers search
    expect(searchParts("BRK-3101", { includeUnpublished: true })).toHaveLength(1); // what staff search
  });

  it("updates price and stock of existing parts and keeps whether they're published", async () => {
    const result = await importPartRows(rowsOf(testFile("good-3-price-stock-update.csv")));

    expect(result).toEqual({ ok: true, added: 1, updated: 7, skipped: [] });
    expect(findPart("BRK-1042")).toMatchObject({ listPriceCents: 4995, stock: 30, published: true });
    expect(findPart("ALT-9020")).toMatchObject({ listPriceCents: 30500, stock: 3, published: false });
    expect(findPart("TMB-3310")).toMatchObject({ published: false });
  });

  it("saves the good rows and reports the bad ones", async () => {
    const before = listParts().length;
    const result = await importPartRows(rowsOf(testFile("bad-1-missing-and-invalid-values.csv")));

    if (!result.ok) throw new Error(result.error);
    expect(result.added).toBe(2);
    expect(result.skipped.map((row) => row.line)).toEqual([2, 3, 4, 5, 6, 7, 9, 10]);
    expect(listParts()).toHaveLength(before + 2);
    expect(findPart("EXH-7730")).toBeUndefined();
  });

  it("saves nothing when every row is bad", async () => {
    const before = structuredClone(listParts());
    const result = await importPartRows([{ line: 2, values: ["BRK-1042", "Pads", "abc", "5"] }]);

    expect(result).toEqual({ ok: false, error: "None of the rows could be uploaded. Fix or delete the rows with problems." });
    expect(listParts()).toEqual(before);
  });

  it("refuses rows that aren't in the shape the page sends", async () => {
    expect(await importPartRows([])).toEqual({ ok: false, error: "The upload didn't contain any parts." });
    expect(await importPartRows("BRK-1042,Pads,1.00,1")).toEqual({ ok: false, error: "The upload didn't contain any parts." });
    expect(await importPartRows([{ line: 2, values: [1, 2, 3, 4] }])).toEqual({
      ok: false,
      error: "The upload didn't contain any parts.",
    });
  });

  it("only lets staff upload", async () => {
    startSession("u2"); // a customer
    const before = structuredClone(listParts());
    const result = await importPartRows(rowsOf(testFile("good-1-brakes-suspension.csv")));

    expect(result).toEqual({ ok: false, error: "Only staff can upload parts." });
    expect(listParts()).toEqual(before);
  });
});
