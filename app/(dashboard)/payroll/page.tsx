import { getAvailablePeriods, getPayrollForPeriod } from "@/services/payroll";
import { PayrollView } from "@/components/features/payroll/payroll-view";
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

  return <PayrollView rows={rows} period={period} availablePeriods={periodOptions} />;
}
