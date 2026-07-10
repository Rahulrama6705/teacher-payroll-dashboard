import { GraduationCap } from "lucide-react";
import { NavLinks } from "@/components/layout/nav-links";
import { LogoutButton } from "@/components/layout/logout-button";

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">Coral Academy</p>
          <p className="text-xs text-slate-500">Payroll Dashboard</p>
        </div>
      </div>
      <NavLinks />
      <div className="border-t border-slate-100 px-3 py-3">
        <LogoutButton />
      </div>
    </aside>
  );
}
