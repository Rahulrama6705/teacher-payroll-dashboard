import { createClient } from "@/lib/supabase/server";

export interface DashboardSummary {
  totalTeachers: number;
  totalClasses: number;
  totalPayroll: number;
  pendingPayments: number;
  paidPayments: number;
  payrollByTeacher: { teacher: string; amount: number }[];
  hoursByTeacher: { teacher: string; hours: number }[];
  monthlyPayroll: { period: string; amount: number }[];
  classDistribution: { teacher: string; count: number }[];
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const supabase = await createClient();

  const [teachersRes, classesRes, payrollRes] = await Promise.all([
    supabase.from("teachers").select("id, full_name"),
    supabase.from("classes").select("id, teacher_id"),
    supabase.from("payroll").select("teacher_id, payroll_period, total_amount, total_hours, payout_status"),
  ]);

  if (teachersRes.error) throw new Error(teachersRes.error.message);
  if (classesRes.error) throw new Error(classesRes.error.message);
  if (payrollRes.error) throw new Error(payrollRes.error.message);

  const teachers = teachersRes.data ?? [];
  const classes = classesRes.data ?? [];
  const payroll = payrollRes.data ?? [];

  const teacherNameById = new Map(teachers.map((t) => [t.id, t.full_name]));

  let totalPayroll = 0;
  let pendingPayments = 0;
  let paidPayments = 0;
  const payrollByTeacherMap = new Map<string, number>();
  const hoursByTeacherMap = new Map<string, number>();
  const monthlyMap = new Map<string, number>();

  for (const row of payroll) {
    const amount = Number(row.total_amount);
    const hours = Number(row.total_hours);
    totalPayroll += amount;
    if (row.payout_status === "pending") pendingPayments += 1;
    else paidPayments += 1;

    const teacherName = teacherNameById.get(row.teacher_id) ?? "Unknown";
    payrollByTeacherMap.set(teacherName, (payrollByTeacherMap.get(teacherName) ?? 0) + amount);
    hoursByTeacherMap.set(teacherName, (hoursByTeacherMap.get(teacherName) ?? 0) + hours);
    monthlyMap.set(row.payroll_period, (monthlyMap.get(row.payroll_period) ?? 0) + amount);
  }

  const classCountMap = new Map<string, number>();
  for (const cls of classes) {
    const name = teacherNameById.get(cls.teacher_id) ?? "Unknown";
    classCountMap.set(name, (classCountMap.get(name) ?? 0) + 1);
  }

  return {
    totalTeachers: teachers.length,
    totalClasses: classes.length,
    totalPayroll,
    pendingPayments,
    paidPayments,
    payrollByTeacher: Array.from(payrollByTeacherMap, ([teacher, amount]) => ({ teacher, amount })).sort(
      (a, b) => b.amount - a.amount
    ),
    hoursByTeacher: Array.from(hoursByTeacherMap, ([teacher, hours]) => ({ teacher, hours })).sort(
      (a, b) => b.hours - a.hours
    ),
    monthlyPayroll: Array.from(monthlyMap, ([period, amount]) => ({ period, amount })).sort((a, b) =>
      a.period.localeCompare(b.period)
    ),
    classDistribution: Array.from(classCountMap, ([teacher, count]) => ({ teacher, count })).sort(
      (a, b) => b.count - a.count
    ),
  };
}
