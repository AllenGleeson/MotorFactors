import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { findUserById, type User } from "./users";

type Staff = Extract<User, { role: "staff" }>;

// The session cookie holds only the user id and an expiry, signed with a
// server-side secret so the browser can't change it to someone else's id.
// Everything else (role, price level) is looked up on the server each time.

const COOKIE_NAME = "session";
const MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set (see .env.example)");
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export async function createSession(userId: string) {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = `${userId}.${expires}`;
  (await cookies()).set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<User | undefined> {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return undefined;

  const [userId, expires, signature] = value.split(".");
  if (!userId || !expires || !signature) return undefined;

  const expected = Buffer.from(sign(`${userId}.${expires}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return undefined;

  // Next 16 (Cache Components) needs io() before reading the clock, so the expiry
  // check always runs per request instead of being baked into a prerendered page.
  await io();
  if (Number(expires) < Date.now()) return undefined;

  return findUserById(userId);
}

// For staff-only pages: returns the staff user, or sends anyone else to the login page.
export async function requireStaff(): Promise<Staff> {
  const user = await getCurrentUser();
  if (!user || user.role !== "staff") redirect("/");
  return user;
}
