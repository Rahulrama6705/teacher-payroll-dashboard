import "server-only";
import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, WeeklyPayrollResult } from "@/types/database";
import { getResendClient } from "@/services/email/resend-client";
import { hasSuccessfulEmail, insertEmailLog } from "@/services/email/email-logs";
import { renderPayrollEmailHtml } from "@/templates/payroll-email";
import { serverEnv } from "@/lib/env-server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { getCurrentPayrollWeek } from "@/lib/payroll-week";

type Client = SupabaseClient<Database>;

export type TeacherEmailOutcome = "sent" | "skipped" | "failed";

export interface TeacherEmailResult {
  teacherId: string;
  teacherName: string;
  outcome: TeacherEmailOutcome;
  error?: string;
}

export interface WeeklyPayrollEmailJobSummary {
  cronRunId: string;
  weekStart: string;
  weekEnd: string;
  totalTeachers: number;
  sent: number;
  skipped: number;
  failed: number;
  results: TeacherEmailResult[];
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
}

/**
 * Sends (or skips, or fails) the payroll email for a single teacher, and
 * always logs the outcome. Never throws — a failure for one teacher must not
 * stop the rest of the run, per the job's error-handling requirements.
 */
export async function sendPayrollEmailForTeacher(
  supabase: Client,
  teacher: WeeklyPayrollResult,
  weekStart: string,
  weekEnd: string,
  cronRunId: string
): Promise<TeacherEmailResult> {
  const base = { teacherId: teacher.teacher_id, teacherName: teacher.teacher_name };

  try {
    const alreadySent = await hasSuccessfulEmail(supabase, teacher.teacher_id, weekStart, weekEnd);
    if (alreadySent) {
      return { ...base, outcome: "skipped" };
    }

    if (!teacher.teacher_email || !teacher.teacher_email.includes("@")) {
      throw new Error(`Invalid or missing email address for ${teacher.teacher_name}.`);
    }

    const html = renderPayrollEmailHtml({
      teacherName: teacher.teacher_name,
      teacherEmail: teacher.teacher_email,
      weekStart,
      weekEnd,
      totalClasses: teacher.total_classes,
      totalHours: teacher.total_hours,
      hourlyRate: teacher.hourly_rate,
      rateType: teacher.rate_type,
      totalAmount: teacher.total_amount,
      payrollStatus: "Pending",
      paymentDate: null,
    });

    const resend = getResendClient();
    const { data, error } = await resend.emails.send({
      from: serverEnv.EMAIL_FROM_ADDRESS,
      to: teacher.teacher_email,
      subject: "Weekly Payroll Summary",
      html,
    });

    if (error) {
      throw new Error(error.message || "Resend API returned an error.");
    }

    await insertEmailLog(supabase, {
      teacher_id: teacher.teacher_id,
      teacher_name: teacher.teacher_name,
      teacher_email: teacher.teacher_email,
      week_start: weekStart,
      week_end: weekEnd,
      amount: teacher.total_amount,
      status: "sent",
      resend_message_id: data?.id ?? null,
      sent_at: new Date().toISOString(),
      error_message: null,
      cron_run_id: cronRunId,
    });

    return { ...base, outcome: "sent" };
  } catch (err) {
    const errorMessage = extractErrorMessage(err);

    // Logging the failure is also wrapped — if even this write fails (e.g.
    // transient DB issue), we still return a "failed" result to the caller
    // instead of throwing and aborting the rest of the run.
    try {
      await insertEmailLog(supabase, {
        teacher_id: teacher.teacher_id,
        teacher_name: teacher.teacher_name,
        teacher_email: teacher.teacher_email ?? "",
        week_start: weekStart,
        week_end: weekEnd,
        amount: teacher.total_amount,
        status: "failed",
        resend_message_id: null,
        sent_at: null,
        error_message: errorMessage,
        cron_run_id: cronRunId,
      });
    } catch {
      // Swallow — the function's return value already communicates the failure.
    }

    return { ...base, outcome: "failed", error: errorMessage };
  }
}

/**
 * The cron job's entry point. Uses the service-role client since no admin is
 * logged in when this runs. Computes the current Mon-Fri payroll week (or
 * uses an explicit override, for local testing), fetches every teacher's
 * weekly totals via calculate_weekly_payroll, and processes each teacher
 * independently so one failure never blocks the rest.
 */
export async function runWeeklyPayrollEmailJob(
  weekStartOverride?: string,
  weekEndOverride?: string
): Promise<WeeklyPayrollEmailJobSummary> {
  const supabase = createServiceRoleClient();
  const cronRunId = randomUUID();

  const { weekStart, weekEnd } =
    weekStartOverride && weekEndOverride
      ? { weekStart: weekStartOverride, weekEnd: weekEndOverride }
      : getCurrentPayrollWeek();

  const { data: teachers, error } = await supabase.rpc("calculate_weekly_payroll", {
    p_week_start: weekStart,
    p_week_end: weekEnd,
  });

  if (error) {
    throw new Error(`Failed to calculate weekly payroll: ${error.message}`);
  }

  const results: TeacherEmailResult[] = [];
  for (const teacher of teachers ?? []) {
    const result = await sendPayrollEmailForTeacher(supabase, teacher, weekStart, weekEnd, cronRunId);
    results.push(result);
  }

  return {
    cronRunId,
    weekStart,
    weekEnd,
    totalTeachers: results.length,
    sent: results.filter((r) => r.outcome === "sent").length,
    skipped: results.filter((r) => r.outcome === "skipped").length,
    failed: results.filter((r) => r.outcome === "failed").length,
    results,
  };
}
