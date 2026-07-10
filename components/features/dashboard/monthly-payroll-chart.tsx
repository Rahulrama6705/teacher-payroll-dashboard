"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CHART_INK, SEQUENTIAL_BLUE } from "@/utils/chart-colors";
import { formatCurrency, formatPeriodLabel } from "@/utils/format";

export function MonthlyPayrollChart({ data }: { data: { period: string; amount: number }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Payroll</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="monthlyPayrollFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SEQUENTIAL_BLUE} stopOpacity={0.1} />
                <stop offset="100%" stopColor={SEQUENTIAL_BLUE} stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={CHART_INK.gridline} />
            <XAxis
              dataKey="period"
              tickFormatter={(value: string) => formatPeriodLabel(value).split(" ")[0]}
              tick={{ fill: CHART_INK.muted, fontSize: 12 }}
              axisLine={{ stroke: CHART_INK.baseline }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: CHART_INK.muted, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `$${value >= 1000 ? `${value / 1000}k` : value}`}
            />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value))}
              labelFormatter={(label) => formatPeriodLabel(String(label))}
              contentStyle={{ borderRadius: 8, borderColor: CHART_INK.gridline, fontSize: 13 }}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke={SEQUENTIAL_BLUE}
              strokeWidth={2}
              fill="url(#monthlyPayrollFill)"
              dot={{ r: 4, fill: SEQUENTIAL_BLUE, stroke: CHART_INK.surface, strokeWidth: 2 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
