"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { login, type LoginState } from "@/app/actions/auth";
import { CUSTOMER_TYPE_LABELS, DEMO_PASSWORD, listUsers } from "@/lib/users";
import { resetDb } from "@/lib/demo-db";
import { LevelBadge } from "@/app/ui/level-badge";
import { useDemoReady } from "@/app/ui/use-demo";

// Test-login cards, grouped: staff, then each customer type.
function quickLoginGroups() {
  const users = listUsers();
  return [
    { title: "Staff", users: users.filter((u) => u.role === "staff") },
    ...(["garage", "mechanic", "body_shop"] as const).map((type) => ({
      title: `${CUSTOMER_TYPE_LABELS[type]}s`,
      users: users.filter((u) => u.role === "customer" && u.customerType === type),
    })),
  ];
}

const inputClass =
  "w-full cursor-text rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-navy-600 focus:ring-4 focus:ring-navy-100 focus:outline-none";

export function LoginForm() {
  const router = useRouter();
  const ready = useDemoReady(); // the cards show saved price levels, so wait for this browser's data
  const [state, action, pending] = useActionState(async (previous: LoginState, formData: FormData) => {
    const result = await login(previous, formData);
    if (result?.redirectTo) router.push(result.redirectTo);
    return result;
  }, undefined);

  return (
    <div className="space-y-10">
      {/* In this demo the form is switched off: everyone logs in with a test login below.
          Disabled fields ignore the mouse, so the cursor and tooltip sit on this wrapper. */}
      <div className="group relative cursor-not-allowed" aria-describedby="login-disabled-tip">
        <span
          id="login-disabled-tip"
          role="tooltip"
          className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-navy-950 px-3 py-1.5 text-sm font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
        >
          Use a test login
        </span>
        <form action={action} className="pointer-events-none space-y-5 rounded-2xl border border-slate-200 bg-slate-100/70 p-8 opacity-60 shadow-sm select-none">
          <fieldset disabled className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                defaultValue={state?.email}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className={inputClass}
              />
            </div>

            {state?.error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {state.error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full cursor-pointer rounded-lg bg-navy-900 px-4 py-2.5 font-medium text-white shadow-sm hover:bg-navy-800 focus:ring-4 focus:ring-navy-100 focus:outline-none disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Logging in…" : "Log in"}
            </button>
          </fieldset>
        </form>
      </div>

      {ready && (
        <section className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <h2 className="text-xs font-medium text-slate-500">Test logins · display only</h2>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {quickLoginGroups().map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{group.title}</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {group.users.map((u) => (
                  <li key={u.id}>
                    {/* Each button submits the real login form action with that user's details. */}
                    <form action={action}>
                      <input type="hidden" name="email" value={u.email} />
                      <input type="hidden" name="password" value={DEMO_PASSWORD} />
                      <button
                        type="submit"
                        disabled={pending}
                        title={u.email}
                        className="flex w-full cursor-pointer flex-col items-start gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-xs transition hover:border-navy-600 hover:shadow-sm disabled:cursor-wait disabled:opacity-60"
                      >
                        <span className="text-sm font-medium text-slate-900">{u.name}</span>
                        {u.role === "customer" ? (
                          <LevelBadge level={u.level} />
                        ) : (
                          <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                            Staff
                          </span>
                        )}
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <p className="text-center text-xs text-slate-500">
            This demo keeps changes in your browser only.{" "}
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Reset all parts, uploads and price levels back to the starting data?")) resetDb();
              }}
              className="cursor-pointer text-navy-700 underline hover:text-navy-900"
            >
              Reset demo data
            </button>
          </p>
        </section>
      )}
    </div>
  );
}
