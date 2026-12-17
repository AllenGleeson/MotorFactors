import type { SortDir } from "./table-params";
import { getDb, saveDb } from "./demo-db";
import { SEED_USERS } from "./seed-data";

// Demo users (lib/seed-data.ts). Changed price levels are kept in this browser
// (lib/demo-db.ts) because GitHub Pages has no server or database.

export const PRICE_LEVELS = ["bronze", "silver", "gold"] as const;
export type PriceLevel = (typeof PRICE_LEVELS)[number];

export function isPriceLevel(value: unknown): value is PriceLevel {
  return typeof value === "string" && (PRICE_LEVELS as readonly string[]).includes(value);
}

export type CustomerType = "garage" | "mechanic" | "body_shop";

export type User =
  | { id: string; email: string; name: string; role: "staff" }
  | {
      id: string;
      email: string;
      name: string;
      role: "customer";
      customerType: CustomerType;
      level: PriceLevel;
    };

export type DemoUser = User & { password: string };

export { DEMO_PASSWORD } from "./seed-data";


// Strip the password, and use the customer's current level if staff changed it.
function toPublic(user: DemoUser): User {
  const { password, ...rest } = user;
  void password;
  return rest.role === "customer" ? { ...rest, level: getDb().levels[rest.id] ?? rest.level } : rest;
}

export function listUsers(): User[] {
  return SEED_USERS.map(toPublic);
}

export function findUserById(id: string): User | undefined {
  const user = SEED_USERS.find((u) => u.id === id);
  return user && toPublic(user);
}

export type Customer = Extract<User, { role: "customer" }>;

export function listCustomers(): Customer[] {
  return listUsers().filter((u): u is Customer => u.role === "customer");
}

export type LevelChange = { id: string; from: PriceLevel; to: PriceLevel };

// Sets customers' price levels. Returns what actually changed, including each
// customer's old level so the change can be undone. Customers already on the
// requested level, and ids that aren't customers, are skipped.
// Saved in this browser. Callers must check the person is staff (see app/actions/customers.ts).
export function applyCustomerLevels(entries: { id: string; level: PriceLevel }[]): LevelChange[] {
  const levels = getDb().levels;
  const changes: LevelChange[] = [];
  for (const { id, level } of entries) {
    const user = findUserById(id);
    if (user?.role === "customer" && user.level !== level) {
      changes.push({ id, from: user.level, to: level });
      levels[id] = level;
    }
  }
  saveDb();
  return changes;
}

// Every word must appear in the name, email or type ("body shop", "mechanic"…).
export function searchCustomers(query: string): Customer[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const customers = listCustomers();
  if (words.length === 0) return customers;
  return customers.filter((c) => {
    const searchable = `${c.name} ${c.email} ${CUSTOMER_TYPE_LABELS[c.customerType]}`.toLowerCase();
    return words.every((word) => searchable.includes(word));
  });
}

export const CUSTOMER_PROFILE_SORT_KEYS = ["name", "type", "level"] as const;
type CustomerSortKey = (typeof CUSTOMER_PROFILE_SORT_KEYS)[number];

const LEVEL_RANK: Record<PriceLevel, number> = { bronze: 0, silver: 1, gold: 2 };
const compareText = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" });

const CUSTOMER_COMPARERS: Record<CustomerSortKey, (a: Customer, b: Customer) => number> = {
  name: (a, b) => compareText(a.name, b.name),
  type: (a, b) => compareText(CUSTOMER_TYPE_LABELS[a.customerType], CUSTOMER_TYPE_LABELS[b.customerType]),
  level: (a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level], // bronze → silver → gold
};

// Returns a new sorted array. Ties fall back to name so the order never jumps around.
export function sortCustomers(rows: Customer[], sort: string | undefined, dir: SortDir): Customer[] {
  if (!sort || !(sort in CUSTOMER_COMPARERS)) return rows;
  const compare = CUSTOMER_COMPARERS[sort as CustomerSortKey];
  const sign = dir === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => sign * compare(a, b) || CUSTOMER_COMPARERS.name(a, b));
}

export function checkCredentials(email: string, password: string): User | undefined {
  const user = SEED_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || user.password !== password) return undefined;
  return toPublic(user);
}

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  garage: "Garage",
  mechanic: "Mechanic",
  body_shop: "Body shop",
};
