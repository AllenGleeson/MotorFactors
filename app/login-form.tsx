"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import type { PriceLevel } from "@/lib/users";
import { LevelBadge } from "@/app/ui/level-badge";

type QuickLoginUser = { id: string; email: string; name: string; level?: PriceLevel };
export type QuickLoginGroup = { title: string; users: QuickLoginUser[] };

const inputClass =
  "w-full cursor-text rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-navy-600 focus:ring-4 focus:ring-navy-100 focus:outline-none";

export function LoginForm({
  quickLoginGroups,
  demoPassword,
}: {
  quickLoginGroups: QuickLoginGroup[];
  demoPassword?: string;
}) {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <div className="space-y-10">
      <form action={action} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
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
      </form>

      {demoPassword && (
        <section className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <h2 className="text-xs font-medium text-slate-500">Test logins · display only</h2>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {quickLoginGroups.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{group.title}</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {group.users.map((u) => (
                  <li key={u.id}>
                    {/* Each button submits the real login form action with that user's details. */}
                    <form action={action}>
                      <input type="hidden" name="email" value={u.email} />
                      <input type="hidden" name="password" value={demoPassword} />
                      <button
                        type="submit"
                        disabled={pending}
                        title={u.email}
                        className="flex w-full cursor-pointer flex-col items-start gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-xs transition hover:border-navy-600 hover:shadow-sm disabled:cursor-wait disabled:opacity-60"
                      >
                        <span className="text-sm font-medium text-slate-900">{u.name}</span>
                        {u.level ? (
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
        </section>
      )}
    </div>
  );
}
