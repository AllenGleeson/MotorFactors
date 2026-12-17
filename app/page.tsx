import { CUSTOMER_TYPE_LABELS, DEMO_PASSWORD, listUsers, type User } from "@/lib/users";
import { Logo } from "@/app/ui/logo";
import { LoginForm, type QuickLoginGroup } from "./login-form";

export default function LoginPage() {
  // Quick-login buttons are a convenience for local testing only.
  // They are never rendered (or sent to the browser) in a production build.
  const showQuickLogins = process.env.NODE_ENV !== "production";
  const users = showQuickLogins ? listUsers() : [];

  const toQuickLogin = (u: User) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    level: u.role === "customer" ? u.level : undefined,
  });

  const groups: QuickLoginGroup[] = [
    { title: "Staff", users: users.filter((u) => u.role === "staff").map(toQuickLogin) },
    ...(["garage", "mechanic", "body_shop"] as const).map((type) => ({
      title: `${CUSTOMER_TYPE_LABELS[type]}s`,
      users: users.filter((u) => u.role === "customer" && u.customerType === type).map(toQuickLogin),
    })),
  ].filter((g) => g.users.length > 0);

  return (
    <main className="flex flex-1 cursor-default flex-col items-center border-t-4 border-brand-500 px-4 py-16">
      <div className="w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Check your trade prices</h1>
          <p className="mt-1 text-slate-500">Log in to see your prices and what&rsquo;s in stock.</p>
        </div>
        <LoginForm quickLoginGroups={groups} demoPassword={showQuickLogins ? DEMO_PASSWORD : undefined} />
      </div>
    </main>
  );
}
