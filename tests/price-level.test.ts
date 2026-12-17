// Staff changing a customer's price level, and the prices that customer then sees.

import { beforeEach, describe, expect, it } from "vitest";
import { findUserById } from "@/lib/users";
import { priceForLevel } from "@/lib/pricing";
import { resetDb } from "@/lib/demo-db";
import { startSession } from "@/lib/session";
import { bulkSetCustomerLevel, undoCustomerLevels } from "@/app/actions/customers";

// From lib/seed-data.ts: u2 Murphy's Garage is Bronze, u3 O'Brien Motors is Silver.
const levelOf = (id: string) => {
  const user = findUserById(id);
  return user?.role === "customer" ? user.level : undefined;
};

beforeEach(() => {
  resetDb();
  startSession("u1"); // staff
});

describe("price levels", () => {
  it("take 10%, 15% and 20% off the list price", () => {
    // BRK-1042 from the brief: list price €48.50
    expect(priceForLevel(4850, "bronze")).toBe(4365);
    expect(priceForLevel(4850, "silver")).toBe(4123); // €41.225 rounds to €41.23
    expect(priceForLevel(4850, "gold")).toBe(3880);
  });
});

describe("changing a customer's price level", () => {
  it("moves a customer to a new level", async () => {
    const result = await bulkSetCustomerLevel(["u2"], "gold");

    expect(result).toEqual({
      ok: true,
      message: "Murphy's Garage moved from Bronze to Gold.",
      undo: [{ id: "u2", level: "bronze" }],
    });
    expect(levelOf("u2")).toBe("gold");
  });

  it("moves several customers at once and leaves out any already on that level", async () => {
    const result = await bulkSetCustomerLevel(["u2", "u3", "u4"], "gold"); // u4 is already Gold

    expect(result).toMatchObject({ ok: true, message: "Moved 2 customers to Gold." });
    expect(result.ok && result.undo).toEqual([
      { id: "u2", level: "bronze" },
      { id: "u3", level: "silver" },
    ]);
    expect([levelOf("u2"), levelOf("u3"), levelOf("u4")]).toEqual(["gold", "gold", "gold"]);
  });

  it("can be undone", async () => {
    const result = await bulkSetCustomerLevel(["u2", "u3"], "gold");
    if (!result.ok) throw new Error(result.error);

    expect(await undoCustomerLevels(result.undo)).toEqual({
      ok: true,
      message: "Undone: 2 customers back on their previous level.",
    });
    expect([levelOf("u2"), levelOf("u3")]).toEqual(["bronze", "silver"]);
  });

  it("refuses a level that doesn't exist, or no customers", async () => {
    expect(await bulkSetCustomerLevel(["u2"], "platinum")).toEqual({ ok: false, error: "Choose Bronze, Silver or Gold." });
    expect(await bulkSetCustomerLevel([], "gold")).toEqual({ ok: false, error: "Select at least one customer." });
    expect(levelOf("u2")).toBe("bronze");
  });

  it("doesn't give a staff account a price level", async () => {
    const result = await bulkSetCustomerLevel(["u1"], "gold");

    expect(result).toMatchObject({ ok: true, undo: [] });
    expect(findUserById("u1")).not.toHaveProperty("level");
  });

  it("only lets staff change levels", async () => {
    startSession("u2"); // Murphy's Garage trying to move itself to Gold

    expect(await bulkSetCustomerLevel(["u2"], "gold")).toEqual({ ok: false, error: "Only staff can change price levels." });
    expect(await undoCustomerLevels([{ id: "u3", level: "gold" }])).toEqual({
      ok: false,
      error: "Only staff can change price levels.",
    });
    expect([levelOf("u2"), levelOf("u3")]).toEqual(["bronze", "silver"]);
  });
});
