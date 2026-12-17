import type { PriceLevel } from "./users";

// Discount off list price for each level, as a whole percentage.
export const LEVEL_DISCOUNT_PERCENT: Record<PriceLevel, number> = {
  bronze: 10,
  silver: 15,
  gold: 20,
};

// All money is handled as whole cents (integers) to avoid floating-point errors
// like 0.1 + 0.2 = 0.30000000000000004. Prices are ex VAT.
export function priceForLevel(listPriceCents: number, level: PriceLevel): number {
  const percentToPay = 100 - LEVEL_DISCOUNT_PERCENT[level];
  // Round to the nearest cent (half a cent rounds up).
  return Math.round((listPriceCents * percentToPay) / 100);
}

const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

export function formatEuro(cents: number): string {
  return euro.format(cents / 100);
}
