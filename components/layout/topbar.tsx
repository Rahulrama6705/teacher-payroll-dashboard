import { MobileSidebar } from "@/components/layout/mobile-sidebar";

export function Topbar({ userEmail }: { userEmail?: string | null }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <MobileSidebar />
        <p className="text-sm font-semibold text-slate-900 lg:hidden">Coral Academy</p>
      </div>
      {userEmail && (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span className="hidden sm:inline">Signed in as</span>
          <span className="font-medium text-slate-900">{userEmail}</span>
        </div>
      )}
    </header>
  );
}
