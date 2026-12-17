"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { PriceLevel } from "@/lib/users"; // type only: lib/users is server-only
import { LEVEL_DISCOUNT_PERCENT } from "@/lib/pricing";
import { LEVEL_STYLES } from "./level-badge";

const LEVELS = Object.keys(LEVEL_STYLES) as PriceLevel[]; // bronze, silver, gold
const MENU_HEIGHT = 140; // roughly, to decide whether to open up or down

const title = (level: PriceLevel) => level[0].toUpperCase() + level.slice(1);

// A price level picker that looks like the level badge. A custom list rather than a
// <select>, because the browser draws a select's open list itself and it can't be styled.
// The list uses fixed positioning so the table's scroll box can't cut it off.
export function LevelSelect({
  value,
  onChange,
  label,
}: {
  value: PriceLevel;
  onChange: (level: PriceLevel) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0); // highlighted option while the list is open
  const [position, setPosition] = useState<{ left: number; top?: number; bottom?: number; width: number }>();
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const style = LEVEL_STYLES[value];

  function show() {
    const rect = buttonRef.current!.getBoundingClientRect();
    const roomBelow = window.innerHeight - rect.bottom;
    setPosition(
      roomBelow > MENU_HEIGHT
        ? { left: rect.left, top: rect.bottom + 4, width: rect.width }
        : { left: rect.left, bottom: window.innerHeight - rect.top + 4, width: rect.width },
    );
    setActive(LEVELS.indexOf(value));
    setOpen(true);
  }

  function choose(level: PriceLevel) {
    setOpen(false);
    buttonRef.current?.focus();
    if (level !== value) onChange(level);
  }

  // Close on a click elsewhere, or if the page scrolls or resizes (the list would drift).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function onKeyDown(e: KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, LEVELS.length - 1));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
    else if (e.key === "Enter" || e.key === " ") choose(LEVELS[active]);
    else if (e.key === "Escape" || e.key === "Tab") setOpen(false);
    else return;
    if (e.key !== "Tab") e.preventDefault();
  }

  return (
    // Stop clicks reaching the table row, which would tick or untick it.
    <div ref={ref} className="inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${LEVELS[active]}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`flex w-44 cursor-pointer items-center gap-2 rounded-lg py-1.5 pr-2.5 pl-3 text-sm font-medium ring-1 ring-inset transition focus:ring-2 focus:ring-navy-500 focus:outline-none ${style.select}`}
      >
        <span className={`size-2 shrink-0 rounded-full ${style.dot}`} />
        <span className="flex-1 text-left">
          {title(value)} · {LEVEL_DISCOUNT_PERCENT[value]}% off
        </span>
        <ChevronIcon className={`size-4 opacity-60 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && position && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          style={{ left: position.left, top: position.top, bottom: position.bottom, minWidth: position.width }}
          className="fixed z-50 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
        >
          {LEVELS.map((level, i) => (
            <li
              key={level}
              id={`${id}-${level}`}
              role="option"
              aria-selected={level === value}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(level)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm ${
                i === active ? "bg-slate-100" : ""
              }`}
            >
              <span className={`size-2 shrink-0 rounded-full ${LEVEL_STYLES[level].dot}`} />
              <span className="font-medium text-slate-900">{title(level)}</span>
              <span className="text-slate-500">{LEVEL_DISCOUNT_PERCENT[level]}% off</span>
              <CheckIcon className={`ml-auto size-4 text-navy-700 ${level === value ? "" : "invisible"}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ChevronIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        d="M5.2 7.2a.75.75 0 0 1 1.06 0L10 10.94l3.74-3.74a.75.75 0 1 1 1.06 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0L5.2 8.26a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CheckIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.58l7.3-7.3a1 1 0 0 1 1.4 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
