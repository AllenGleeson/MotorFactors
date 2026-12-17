"use server";

import { redirect } from "next/navigation";
import { checkCredentials } from "@/lib/users";
import { createSession, deleteSession } from "@/lib/session";

export type LoginState = { error?: string } | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return { error: "Enter your email and password." };
  }

  const user = checkCredentials(email, password);
  // Same message whether the email or the password was wrong,
  // so the form doesn't reveal which emails have accounts.
  if (!user) return { error: "Email or password is incorrect." };

  await createSession(user.id);
  redirect(user.role === "staff" ? "/staff" : "/account");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
