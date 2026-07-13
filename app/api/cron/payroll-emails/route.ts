import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { shouldRunPayrollJobNow, getCurrentPayrollWeek } from "@/lib/payroll-week";
import { runWeeklyPayrollEmailJob } from "@/services/email/payroll-email-service";

// Always runs fresh — never statically cached or pre-rendered.
export const dynamic = "force-dynamic";

/**
 * Invoked by Vercel Cron (see vercel.json). Also usable for local/manual
 * testing via curl with the CRON_SECRET bearer token — see README for exact
 * commands. No browser code ever calls this: it always requires the secret,
 * with no exception for the `force` testing path.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "true";
  const overrideWeekStart = searchParams.get("week_start") ?? undefined;
  const overrideWeekEnd = searchParams.get("week_end") ?? undefined;

  if (!force && !shouldRunPayrollJobNow()) {
    const { weekStart, weekEnd } = getCurrentPayrollWeek();
    return NextResponse.json({
      skipped: true,
      reason: "Not the configured payroll day/hour (set PAYROLL_DAY/PAYROLL_HOUR/PAYROLL_TIMEZONE)",
      currentWeek: { weekStart, weekEnd },
    });
  }

  try {
    const summary = await runWeeklyPayrollEmailJob(overrideWeekStart, overrideWeekEnd);
    return NextResponse.json(summary);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
