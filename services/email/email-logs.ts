import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, PayrollEmailLog, PayrollEmailLogInsert } from "@/types/database";

// These functions take a Supabase client as a parameter rather than
// constructing one themselves, so the exact same logic can run against
// either the service-role client (cron job, no logged-in user) or the
// normal authenticated client (admin's "Resend Email" click in the browser).
type Client = SupabaseClient<Database>;

function mapLog(row: Record<string, unknown>): PayrollEmailLog {
  return {
    id: row.id as string,
    teacher_id: row.teacher_id as string,
    teacher_name: row.teacher_name as string,
    teacher_email: row.teacher_email as string,
    week_start: row.week_start as string,
    week_end: row.week_end as string,
    amount: Number(row.amount),
    status: row.status as PayrollEmailLog["status"],
    resend_message_id: (row.resend_message_id as string | null) ?? null,
    sent_at: (row.sent_at as string | null) ?? null,
    error_message: (row.error_message as string | null) ?? null,
    cron_run_id: row.cron_run_id as string,
    created_at: row.created_at as string,
  };
}

export async function hasSuccessfulEmail(
  supabase: Client,
  teacherId: string,
  weekStart: string,
  weekEnd: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from("payroll_email_logs")
    .select("id")
    .eq("teacher_id", teacherId)
    .eq("week_start", weekStart)
    .eq("week_end", weekEnd)
    .eq("status", "sent")
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data !== null;
}

export async function insertEmailLog(
  supabase: Client,
  log: PayrollEmailLogInsert
): Promise<PayrollEmailLog> {
  const { data, error } = await supabase
    .from("payroll_email_logs")
    .insert(log)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return mapLog(data);
}

export interface EmailLogFilters {
  teacherId?: string;
  weekStart?: string;
  status?: "sent" | "failed";
}

export async function getEmailLogs(
  supabase: Client,
  filters: EmailLogFilters = {}
): Promise<PayrollEmailLog[]> {
  let query = supabase
    .from("payroll_email_logs")
    .select("*")
    .order("created_at", { ascending: false });

  if (filters.teacherId) query = query.eq("teacher_id", filters.teacherId);
  if (filters.weekStart) query = query.eq("week_start", filters.weekStart);
  if (filters.status) query = query.eq("status", filters.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapLog);
}

export async function getEmailLogById(
  supabase: Client,
  id: string
): Promise<PayrollEmailLog | null> {
  const { data, error } = await supabase
    .from("payroll_email_logs")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapLog(data) : null;
}
