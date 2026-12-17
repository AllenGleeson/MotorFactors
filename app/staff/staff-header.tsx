import { AppHeader } from "@/app/ui/app-header";
import { StaffNav, type StaffSection } from "./staff-nav";

// Header + tabs used on every staff page.
export function StaffHeader({ name, current }: { name: string; current: StaffSection }) {
  return (
    <>
      <AppHeader
        name={name}
        detail={
          <span className="rounded-full bg-navy-900 px-2.5 py-0.5 font-semibold tracking-wide text-white uppercase">
            Staff
          </span>
        }
      />
      <StaffNav current={current} />
    </>
  );
}
