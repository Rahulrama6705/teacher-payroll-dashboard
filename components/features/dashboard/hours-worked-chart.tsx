"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CHART_INK, SEQUENTIAL_AQUA } from "@/utils/chart-colors";
import { formatHours } from "@/utils/format";

export function HoursWorkedChart({ data }: { data: { teacher: string; hours: number }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hours Worked</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={CHART_INK.gridline} />
            <XAxis
              dataKey="teacher"
              tick={{ fill: CHART_INK.muted, fontSize: 12 }}
              axisLine={{ stroke: CHART_INK.baseline }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: CHART_INK.muted, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(11,11,11,0.04)" }}
              formatter={(value) => formatHours(Number(value))}
              contentStyle={{ borderRadius: 8, borderColor: CHART_INK.gridline, fontSize: 13 }}
            />
            <Bar dataKey="hours" fill={SEQUENTIAL_AQUA} radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
