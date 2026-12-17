// Log in and out. In this demo they run in the browser (there's no server):
// see lib/session.ts for what that means for security.

import { checkCredentials } from "@/lib/users";
import { endSession, startSession } from "@/lib/session";

// After a successful login, `redirectTo` says where to go. After a failed one, `email`
// is sent back so the form can keep it (React clears a form after each submit).
export type LoginState = { error?: string; email?: string; redirectTo?: string } | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return { error: "Enter your email and password.", email: typeof email === "string" ? email : "" };
  }

  const user = checkCredentials(email, password);
  // Same message whether the email or the password was wrong,
  // so the form doesn't reveal which emails have accounts.
  if (!user) return { error: "Email or password is incorrect.", email };

  startSession(user.id);
  return { redirectTo: user.role === "staff" ? "/staff" : "/account" };
}

export function logout() {
  endSession();
}
