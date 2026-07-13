"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getEmailLogById } from "@/services/email/email-logs";
import { sendPayrollEmailForTeacher } from "@/services/email/payroll-email-service";

export interface ResendEmailState {
  error?: string;
  success?: boolean;
}

// Runs with the admin's own authenticated session (browser-triggered click),
// not the service-role client — RLS applies normally here, exactly like every
// other admin action in this app. Only failed emails can be resent.
export async function resendEmailAction(logId: string): Promise<ResendEmailState> {
  const supabase = await createClient();

  const log = await getEmailLogById(supabase, logId);
  if (!log) return { error: "Email log not found." };
  if (log.status !== "failed") return { error: "Only failed emails can be resent." };

  const { data: teachers, error } = await supabase.rpc("calculate_weekly_payroll", {
    p_week_start: log.week_start,
    p_week_end: log.week_end,
  });
  if (error) return { error: error.message };

  const teacher = (teachers ?? []).find((t) => t.teacher_id === log.teacher_id);
  if (!teacher) {
    return {
      error: "No payroll data found for this teacher in that week (their classes may have changed).",
    };
  }

  const result = await sendPayrollEmailForTeacher(
    supabase,
    teacher,
    log.week_start,
    log.week_end,
    randomUUID()
  );

  if (result.outcome === "failed") {
    return { error: result.error ?? "Failed to resend email." };
  }

  revalidatePath("/payroll");
  return { success: true };
}
