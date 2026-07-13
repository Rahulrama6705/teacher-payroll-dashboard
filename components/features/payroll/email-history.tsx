"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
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
import { formatCurrency, formatDate, formatDateTime } from "@/utils/format";
import { resendEmailAction } from "@/services/email/actions";
import type { PayrollEmailLog } from "@/types/database";

function weekLabel(weekStart: string, weekEnd: string): string {
  return `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;
}

function ResendButton({ log }: { log: PayrollEmailLog }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleResend = () => {
    setError(null);
    startTransition(async () => {
      const result = await resendEmailAction(log.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="text-right">
      <Button size="sm" variant="secondary" onClick={handleResend} isLoading={isPending}>
        <RotateCw className="h-3.5 w-3.5" />
        Resend Email
      </Button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function EmailHistory({
  logs,
  teachers,
}: {
  logs: PayrollEmailLog[];
  teachers: { id: string; full_name: string }[];
}) {
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [weekFilter, setWeekFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "sent" | "failed">("all");

  const weeks = useMemo(() => {
    const unique = new Map<string, { weekStart: string; weekEnd: string }>();
    for (const log of logs) {
      unique.set(log.week_start, { weekStart: log.week_start, weekEnd: log.week_end });
    }
    return Array.from(unique.values()).sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  }, [logs]);

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      if (teacherFilter !== "all" && log.teacher_id !== teacherFilter) return false;
      if (weekFilter !== "all" && log.week_start !== weekFilter) return false;
      if (statusFilter !== "all" && log.status !== statusFilter) return false;
      return true;
    });
  }, [logs, teacherFilter, weekFilter, statusFilter]);

  return (
    <Card className="mt-6">
      <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <CardTitle>Weekly Payroll Email History</CardTitle>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="sm:w-44"
          >
            <option value="all">All Teachers</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </Select>
          <Select value={weekFilter} onChange={(e) => setWeekFilter(e.target.value)} className="sm:w-48">
            <option value="all">All Weeks</option>
            {weeks.map((w) => (
              <option key={w.weekStart} value={w.weekStart}>
                {weekLabel(w.weekStart, w.weekEnd)}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "sent" | "failed")}
            className="sm:w-36"
          >
            <option value="all">All Statuses</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
          </Select>
        </div>
      </CardHeader>

      {filtered.length === 0 ? (
        <EmptyState
          title="No payroll emails yet"
          description="Emails sent by the weekly payroll cron job will appear here."
        />
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Teacher</TableHeaderCell>
              <TableHeaderCell>Payroll Week</TableHeaderCell>
              <TableHeaderCell>Amount</TableHeaderCell>
              <TableHeaderCell>Email Status</TableHeaderCell>
              <TableHeaderCell>Sent Time</TableHeaderCell>
              <TableHeaderCell>Resend Message ID</TableHeaderCell>
              <TableHeaderCell>Error</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-medium text-slate-900">{log.teacher_name}</TableCell>
                <TableCell>{weekLabel(log.week_start, log.week_end)}</TableCell>
                <TableCell>{formatCurrency(log.amount)}</TableCell>
                <TableCell>
                  <Badge variant={log.status === "sent" ? "success" : "danger"}>
                    {log.status === "sent" ? "Sent" : "Failed"}
                  </Badge>
                </TableCell>
                <TableCell>{log.sent_at ? formatDateTime(log.sent_at) : "—"}</TableCell>
                <TableCell className="max-w-[160px] truncate text-xs text-slate-500">
                  {log.resend_message_id ?? "—"}
                </TableCell>
                <TableCell className="max-w-[220px] truncate text-xs text-red-600">
                  {log.error_message ?? "—"}
                </TableCell>
                <TableCell>{log.status === "failed" && <ResendButton log={log} />}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
