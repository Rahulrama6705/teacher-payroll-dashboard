import { Users, BookOpen, DollarSign, Clock, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/utils/format";
import type { DashboardSummary } from "@/services/dashboard";

function StatTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p>
    </Card>
  );
}

export function SummaryCards({ summary }: { summary: DashboardSummary }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <StatTile label="Total Teachers" value={String(summary.totalTeachers)} icon={Users} />
      <StatTile label="Total Classes" value={String(summary.totalClasses)} icon={BookOpen} />
      <StatTile
        label="Total Payroll"
        value={formatCurrency(summary.totalPayroll)}
        icon={DollarSign}
      />
      <StatTile
        label="Pending Payments"
        value={String(summary.pendingPayments)}
        icon={Clock}
      />
      <StatTile label="Paid Payments" value={String(summary.paidPayments)} icon={CheckCircle2} />
    </div>
  );
}
