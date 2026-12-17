import Link from "next/link";

const LINKS = [
  { href: "/staff", label: "Dashboard" },
  { href: "/staff/products", label: "Products" },
  { href: "/staff/customers", label: "Customer profiles" },
] as const;

export type StaffSection = (typeof LINKS)[number]["href"];

// Tabs under the header on staff pages. `current` highlights where you are.
export function StaffNav({ current }: { current: StaffSection }) {
  return (
    <nav className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl gap-1 px-4 sm:px-6">
        {LINKS.map((link) => {
          const active = link.href === current;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium ${
                active
                  ? "border-brand-500 text-navy-900"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
