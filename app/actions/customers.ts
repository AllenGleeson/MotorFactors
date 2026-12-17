"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import { applyCustomerLevels, findUserById, isPriceLevel, type PriceLevel } from "@/lib/users";
import type { BulkResult } from "@/lib/bulk-result";

// What Undo sends back: each changed customer with the level they had before.
export type LevelUndo = { id: string; level: PriceLevel }[];

const MAX_CUSTOMERS = 5_000;
const titleCase = (level: string) => level[0].toUpperCase() + level.slice(1);
const plural = (n: number) => `${n} customer${n === 1 ? "" : "s"}`;

// Server actions can be called directly with any arguments, not only from our page,
// so every action checks the caller is staff and checks what was sent.
async function isStaff() {
  const user = await getCurrentUser();
  return user?.role === "staff";
}

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.length <= MAX_CUSTOMERS &&
  value.every((id) => typeof id === "string");

// Moves one or more customers to a level. Used by the Actions menu and by the
// dropdown on each row. Returns the old levels so the page can offer Undo.
export async function bulkSetCustomerLevel(customerIds: unknown, level: unknown): Promise<BulkResult<LevelUndo>> {
  if (!(await isStaff())) return { ok: false, error: "Only staff can change price levels." };
  if (!isIdList(customerIds)) return { ok: false, error: "Select at least one customer." };
  if (!isPriceLevel(level)) return { ok: false, error: "Choose Bronze, Silver or Gold." };

  const changes = applyCustomerLevels(customerIds.map((id) => ({ id, level })));
  revalidatePath("/staff/customers");

  const message =
    changes.length === 1
      ? `${findUserById(changes[0].id)?.name} moved from ${titleCase(changes[0].from)} to ${titleCase(level)}.`
      : `Moved ${plural(changes.length)} to ${titleCase(level)}.`;
  return { ok: true, message, undo: changes.map((c) => ({ id: c.id, level: c.from })) };
}

// Undo: put each customer back on the level they had. Staff could set any of these
// levels by hand anyway, but each entry is still checked.
export async function undoCustomerLevels(entries: unknown): Promise<BulkResult> {
  if (!(await isStaff())) return { ok: false, error: "Only staff can change price levels." };
  if (
    !Array.isArray(entries) ||
    entries.length === 0 ||
    entries.length > MAX_CUSTOMERS ||
    !entries.every((e) => typeof e?.id === "string" && isPriceLevel(e?.level))
  ) {
    return { ok: false, error: "Nothing to undo." };
  }

  const changes = applyCustomerLevels(entries as LevelUndo);
  revalidatePath("/staff/customers");
  return { ok: true, message: `Undone: ${plural(changes.length)} back on their previous level.` };
}
