import Image from "next/image";
import { NavLinks } from "@/components/layout/nav-links";
import { LogoutButton } from "@/components/layout/logout-button";

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
      <div className="px-5 pb-3 pt-5">
        <Image
          src="/coral-academy-logo.png"
          alt="Coral Academy"
          width={150}
          height={26}
          priority
        />
        <p className="mt-2 text-xs text-slate-500">Payroll Dashboard</p>
      </div>
      <NavLinks />
      <div className="border-t border-slate-100 px-3 py-3">
        <LogoutButton />
      </div>
    </aside>
  );
}
