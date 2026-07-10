import { createClient } from "@/lib/supabase/server";
import type { CalculatePayrollResult, Payroll } from "@/types/database";

// All payroll math happens in Postgres (see supabase/sql/02_functions.sql).
// This layer only calls the RPCs and normalizes numeric fields — it never
// computes totals itself.
function mapResult(row: Record<string, unknown>): CalculatePayrollResult {
  return {
    payroll_id: row.payroll_id as string | null,
    teacher_id: row.teacher_id as string,
    teacher_name: row.teacher_name as string,
    subject: row.subject as string,
    rate_type: row.rate_type as CalculatePayrollResult["rate_type"],
    payroll_period: row.payroll_period as string,
    total_classes: Number(row.total_classes),
    total_hours: Number(row.total_hours),
    hourly_rate: Number(row.hourly_rate),
    total_amount: Number(row.total_amount),
    payout_status: row.payout_status as CalculatePayrollResult["payout_status"],
    paid_at: row.paid_at as string | null,
  };
}

export async function getPayrollForPeriod(period: string): Promise<CalculatePayrollResult[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("calculate_payroll", { p_period: period });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapResult);
}

// Distinct "YYYY-MM" periods derived from existing class dates, used to
// populate the period selector.
export async function getAvailablePeriods(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("classes").select("class_date");
  if (error) throw new Error(error.message);

  const periods = new Set<string>();
  for (const row of data ?? []) {
    periods.add((row.class_date as string).slice(0, 7));
  }
  return Array.from(periods).sort().reverse();
}

export async function markPayrollPaid(payrollId: string): Promise<Payroll> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mark_payroll_paid", { p_payroll_id: payrollId });
  if (error) throw new Error(error.message);
  return {
    ...data,
    hourly_rate: Number(data.hourly_rate),
    total_hours: Number(data.total_hours),
    total_amount: Number(data.total_amount),
  } as Payroll;
}
