import { getDb, saveDb } from "./demo-db";
import { findUserById, type User } from "./users";

// Who's logged in, kept in this browser (lib/demo-db.ts). With no server there's
// nothing to check it against: anyone could change it in their browser's dev tools.
// That's acceptable for a demo with made-up data, not for real accounts (see README).

export function getCurrentUser(): User | undefined {
  const id = getDb().sessionUserId;
  return id ? findUserById(id) : undefined;
}

export function startSession(userId: string) {
  getDb().sessionUserId = userId;
  saveDb();
}

export function endSession() {
  getDb().sessionUserId = null;
  saveDb();
}
