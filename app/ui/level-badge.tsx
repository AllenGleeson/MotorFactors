import type { PriceLevel } from "@/lib/users"; // type only: lib/users is server-only
import { LEVEL_DISCOUNT_PERCENT } from "@/lib/pricing";

// Colours for each level, shared with the level picker (app/ui/level-select.tsx).
export const LEVEL_STYLES: Record<PriceLevel, { badge: string; dot: string; select: string }> = {
  bronze: {
    badge: "bg-bronze-50 text-bronze-800 ring-bronze-200",
    dot: "bg-bronze-600",
    select: "bg-bronze-50 text-bronze-900 ring-bronze-200 hover:ring-bronze-400",
  },
  silver: {
    badge: "bg-slate-100 text-slate-700 ring-slate-300",
    dot: "bg-slate-400",
    select: "bg-slate-100 text-slate-800 ring-slate-300 hover:ring-slate-400",
  },
  gold: {
    badge: "bg-amber-50 text-amber-800 ring-amber-300",
    dot: "bg-amber-400",
    select: "bg-amber-50 text-amber-900 ring-amber-300 hover:ring-amber-500",
  },
};

export function LevelBadge({ level, showDiscount = false }: { level: PriceLevel; showDiscount?: boolean }) {
  const style = LEVEL_STYLES[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ring-1 ring-inset ${style.badge}`}
    >
      <span className={`size-1.5 rounded-full ${style.dot}`} />
      {level}
      {showDiscount && <span className="font-medium normal-case tracking-normal">· {LEVEL_DISCOUNT_PERCENT[level]}% off</span>}
    </span>
  );
}
