import type { Part } from "./parts";
import type { PriceLevel } from "./users";
import { SEED_PARTS } from "./seed-data";

// The demo's "database". GitHub Pages only serves files (no server), so everything
// is kept in this browser's localStorage: changes survive a refresh, but each
// browser has its own copy and nobody else sees them. The `server-version` git
// branch has the version with a server, where this would be a real database.

export type Db = {
  parts: Part[];
  levels: Record<string, PriceLevel>; // customer id → level, where staff changed it
  lastUpload: string[]; // part numbers in the most recent CSV upload
  sessionUserId: string | null; // who's logged in
};

const STORAGE_KEY = "ballykeel-demo-v1";

function fresh(): Db {
  return { parts: structuredClone(SEED_PARTS), levels: {}, lastUpload: [], sessionUserId: null };
}

let db: Db | null = null;
let version = 0;
const listeners = new Set<() => void>();

function load(): Db {
  if (typeof window === "undefined") return fresh(); // during the build: starting data
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...fresh(), ...JSON.parse(saved) } : fresh();
  } catch {
    return fresh(); // unreadable or blocked storage: start again
  }
}

export function getDb(): Db {
  db ??= load();
  return db;
}

// Call after changing anything from getDb(): saves it and redraws the page.
export function saveDb() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getDb()));
  } catch {
    // Storage full or blocked: the change still shows until the page is reloaded.
  }
  version++;
  listeners.forEach((listener) => listener());
}

// Back to the starting data, staying logged in.
export function resetDb() {
  db = { ...fresh(), sessionUserId: getDb().sessionUserId };
  saveDb();
}

// For useSyncExternalStore (app/ui/use-demo.ts). Also picks up changes made in
// another tab of the same browser.
export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    db = load();
    version++;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getVersion() {
  return version;
}
