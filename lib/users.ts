import "server-only";
import type { SortDir } from "./table-params";

// TEMPORARY: demo users kept in code until we add a database.
// When the database comes in, passwords will be stored hashed, not like this.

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

type DemoUser = User & { password: string };

export const DEMO_PASSWORD = "demo1234";

const pw = DEMO_PASSWORD;

const users: DemoUser[] = [
  { id: "u1", email: "staff@ballykeel.example", name: "Ballykeel Counter Staff", role: "staff", password: pw },

  // Garages
  { id: "u2", email: "murphys@garage.example", name: "Murphy's Garage", role: "customer", customerType: "garage", level: "bronze", password: pw },
  { id: "u3", email: "obrien@garage.example", name: "O'Brien Motors", role: "customer", customerType: "garage", level: "silver", password: pw },
  { id: "u4", email: "fitzgerald@garage.example", name: "Fitzgerald's Garage", role: "customer", customerType: "garage", level: "gold", password: pw },

  // Mechanics
  { id: "u5", email: "daly@mechanic.example", name: "Daly Auto Repairs", role: "customer", customerType: "mechanic", level: "bronze", password: pw },
  { id: "u6", email: "walsh@mechanic.example", name: "Walsh Mobile Mechanics", role: "customer", customerType: "mechanic", level: "silver", password: pw },
  { id: "u7", email: "ryan@mechanic.example", name: "Ryan's Car Care", role: "customer", customerType: "mechanic", level: "gold", password: pw },

  // Body shops
  { id: "u8", email: "lynch@bodyshop.example", name: "Lynch Panel & Paint", role: "customer", customerType: "body_shop", level: "bronze", password: pw },
  { id: "u9", email: "carroll@bodyshop.example", name: "Carroll Crash Repairs", role: "customer", customerType: "body_shop", level: "silver", password: pw },
  { id: "u10", email: "kelly@bodyshop.example", name: "Kelly Body Shop", role: "customer", customerType: "body_shop", level: "gold", password: pw },
];

// Strip the password before anything leaves this file.
function toPublic(user: DemoUser): User {
  const { password, ...rest } = user;
  void password;
  return rest;
}

export function listUsers(): User[] {
  return users.map(toPublic);
}

export function findUserById(id: string): User | undefined {
  const user = users.find((u) => u.id === id);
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
// TEMPORARY: changes live in memory until the database is added, so they reset
// when the server restarts. Callers must check the person is staff (see app/actions/customers.ts).
export function applyCustomerLevels(entries: { id: string; level: PriceLevel }[]): LevelChange[] {
  const changes: LevelChange[] = [];
  for (const { id, level } of entries) {
    const user = users.find((u) => u.id === id);
    if (user?.role === "customer" && user.level !== level) {
      changes.push({ id, from: user.level, to: level });
      user.level = level;
    }
  }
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
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || user.password !== password) return undefined;
  return toPublic(user);
}

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  garage: "Garage",
  mechanic: "Mechanic",
  body_shop: "Body shop",
};
