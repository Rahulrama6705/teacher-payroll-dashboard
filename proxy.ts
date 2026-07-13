import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Excludes /api/* in addition to static assets: API routes (like the
    // payroll email cron endpoint) authenticate themselves — e.g. via
    // CRON_SECRET — and must not be redirected to /login by this
    // session-cookie-based check, since Vercel Cron invokes them with no
    // browser session at all.
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
