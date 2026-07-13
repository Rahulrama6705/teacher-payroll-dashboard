import { getAvailablePeriods, getPayrollForPeriod } from "@/services/payroll";
import { getTeachers } from "@/services/teachers";
import { getEmailLogs } from "@/services/email/email-logs";
import { createClient } from "@/lib/supabase/server";
import { PayrollView } from "@/components/features/payroll/payroll-view";
import { EmailHistory } from "@/components/features/payroll/email-history";
import { currentPeriod } from "@/utils/format";

const PERIOD_PATTERN = /^\d{4}-\d{2}$/;

export default async function PayrollPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const params = await searchParams;
  const availablePeriods = await getAvailablePeriods();

  const requestedPeriod = params.period;
  const period =
    requestedPeriod && PERIOD_PATTERN.test(requestedPeriod)
      ? requestedPeriod
      : (availablePeriods[0] ?? currentPeriod());

  const periodOptions = availablePeriods.includes(period)
    ? availablePeriods
    : [period, ...availablePeriods];

  const rows = await getPayrollForPeriod(period);

  const supabase = await createClient();
  const [teachers, emailLogs] = await Promise.all([getTeachers(), getEmailLogs(supabase)]);

  return (
    <div>
      <PayrollView rows={rows} period={period} availablePeriods={periodOptions} />
      <EmailHistory
        logs={emailLogs}
        teachers={teachers.map((t) => ({ id: t.id, full_name: t.full_name }))}
      />
    </div>
  );
}
