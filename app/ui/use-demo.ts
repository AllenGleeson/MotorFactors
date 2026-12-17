"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { getVersion, subscribe } from "@/lib/demo-db";
import { getCurrentUser } from "@/lib/session";
import type { User } from "@/lib/users";

// True once this browser's saved data is loaded; the page then redraws whenever it
// changes. False during the build and the first render, which must match the
// static HTML, so pages show "Loading…" until then.
export function useDemoReady(): boolean {
  // Subscribing to the version number (not just true/false) is what makes the
  // page redraw after each change. -1 stands for "not loaded yet".
  const version = useSyncExternalStore(subscribe, getVersion, () => -1);
  return version >= 0;
}

// The logged-in user if they have this role. Anyone else is sent to the login page.
// Returns null while loading or redirecting.
export function useSessionUser<R extends User["role"]>(role: R): Extract<User, { role: R }> | null {
  const ready = useDemoReady();
  const router = useRouter();
  // Read on every render (not just when `ready` changes) so a level change shows straight away.
  const user = ready ? getCurrentUser() : undefined;
  const allowed = user?.role === role;

  useEffect(() => {
    if (ready && !allowed) router.replace("/");
  }, [ready, allowed, router]);

  return allowed ? (user as Extract<User, { role: R }>) : null;
}
