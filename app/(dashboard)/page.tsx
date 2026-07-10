import { getDashboardSummary } from "@/services/dashboard";
import { SummaryCards } from "@/components/features/dashboard/summary-cards";
import { PayrollByTeacherChart } from "@/components/features/dashboard/payroll-by-teacher-chart";
import { HoursWorkedChart } from "@/components/features/dashboard/hours-worked-chart";
import { MonthlyPayrollChart } from "@/components/features/dashboard/monthly-payroll-chart";
import { ClassDistributionChart } from "@/components/features/dashboard/class-distribution-chart";

export default async function DashboardPage() {
  const summary = await getDashboardSummary();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          An overview of Coral Academy&apos;s teacher payroll.
        </p>
      </div>

      <SummaryCards summary={summary} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PayrollByTeacherChart data={summary.payrollByTeacher} />
        <HoursWorkedChart data={summary.hoursByTeacher} />
        <MonthlyPayrollChart data={summary.monthlyPayroll} />
        <ClassDistributionChart data={summary.classDistribution} />
      </div>
    </div>
  );
}
