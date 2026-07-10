"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/state";
import { formatCurrency, formatDateTime, formatHours, formatPeriodLabel } from "@/utils/format";
import { downloadCsv } from "@/utils/csv";
import { markPayrollPaidAction } from "@/app/(dashboard)/payroll/actions";
import type { CalculatePayrollResult } from "@/types/database";

const CSV_HEADERS = ["Teacher", "Classes", "Hours", "Rate", "Total Amount", "Status", "Paid Date"];

function toCsvRows(rows: CalculatePayrollResult[]): (string | number)[][] {
  return rows.map((row) => [
    row.teacher_name,
    row.total_classes,
    row.total_hours,
    `${formatCurrency(row.hourly_rate)}${row.rate_type === "per_hour" ? "/hr" : "/class"}`,
    formatCurrency(row.total_amount),
    row.payout_status === "paid" ? "Paid" : "Pending",
    row.paid_at ? formatDateTime(row.paid_at) : "",
  ]);
}

function PayrollRow({ row }: { row: CalculatePayrollResult }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleMarkPaid = () => {
    if (!row.payroll_id) return;
    setError(null);
    startTransition(async () => {
      const result = await markPayrollPaidAction(row.payroll_id!);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <TableRow>
      <TableCell className="font-medium text-slate-900">{row.teacher_name}</TableCell>
      <TableCell>{row.total_classes}</TableCell>
      <TableCell>{formatHours(row.total_hours)}</TableCell>
      <TableCell>
        {formatCurrency(row.hourly_rate)}
        <span className="text-slate-400">{row.rate_type === "per_hour" ? "/hr" : "/class"}</span>
      </TableCell>
      <TableCell className="font-semibold text-slate-900">
        {formatCurrency(row.total_amount)}
      </TableCell>
      <TableCell>
        <Badge variant={row.payout_status === "paid" ? "success" : "warning"}>
          {row.payout_status === "paid" ? "Paid" : "Pending"}
        </Badge>
      </TableCell>
      <TableCell>{formatDateTime(row.paid_at)}</TableCell>
      <TableCell className="text-right">
        {row.payout_status === "pending" ? (
          <Button size="sm" variant="secondary" onClick={handleMarkPaid} isLoading={isPending}>
            Mark as Paid
          </Button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </TableCell>
    </TableRow>
  );
}

export function PayrollView({
  rows,
  period,
  availablePeriods,
}: {
  rows: CalculatePayrollResult[];
  period: string;
  availablePeriods: string[];
}) {
  const router = useRouter();

  const totalOwed = rows.reduce((sum, row) => sum + row.total_amount, 0);

  const handleExport = () => {
    downloadCsv(`payroll-${period}.csv`, CSV_HEADERS, toCsvRows(rows));
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Payroll</h1>
          <p className="mt-1 text-sm text-slate-500">
            {formatPeriodLabel(period)} · {rows.length} teacher{rows.length === 1 ? "" : "s"} ·{" "}
            {formatCurrency(totalOwed)} total
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={period}
            onChange={(e) => router.push(`/payroll?period=${e.target.value}`)}
            className="sm:w-56"
          >
            {availablePeriods.map((p) => (
              <option key={p} value={p}>
                {formatPeriodLabel(p)}
              </option>
            ))}
          </Select>
          <Button variant="secondary" onClick={handleExport} disabled={rows.length === 0}>
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <Card className="mt-6">
        {rows.length === 0 ? (
          <EmptyState
            title="No payroll for this period"
            description="No completed classes were found for the selected month."
          />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Teacher</TableHeaderCell>
                <TableHeaderCell>Classes</TableHeaderCell>
                <TableHeaderCell>Hours</TableHeaderCell>
                <TableHeaderCell>Rate</TableHeaderCell>
                <TableHeaderCell>Total Amount</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Paid Date</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <PayrollRow key={row.payroll_id ?? row.teacher_id} row={row} />
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
