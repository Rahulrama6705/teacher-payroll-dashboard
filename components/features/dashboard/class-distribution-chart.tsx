"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CATEGORICAL_COLORS, CHART_INK } from "@/utils/chart-colors";

export function ClassDistributionChart({
  data,
}: {
  data: { teacher: string; count: number }[];
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  // Pivot into a single row so each teacher renders as one stacked segment.
  const row: Record<string, number | string> = { name: "Classes" };
  data.forEach((d) => {
    row[d.teacher] = d.count;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Teacher Class Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-16">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[row]} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip
                formatter={(value, name) => {
                  const numericValue = Number(value);
                  const percentage = total ? Math.round((numericValue / total) * 100) : 0;
                  return [`${numericValue} classes (${percentage}%)`, name];
                }}
                contentStyle={{ borderRadius: 8, borderColor: CHART_INK.gridline, fontSize: 13 }}
              />
              {data.map((d, i) => (
                <Bar
                  key={d.teacher}
                  dataKey={d.teacher}
                  stackId="distribution"
                  fill={CATEGORICAL_COLORS[i % CATEGORICAL_COLORS.length]}
                  stroke={CHART_INK.surface}
                  strokeWidth={2}
                  radius={
                    i === 0
                      ? [4, 0, 0, 4]
                      : i === data.length - 1
                        ? [0, 4, 4, 0]
                        : [0, 0, 0, 0]
                  }
                  maxBarSize={32}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
          {data.map((d, i) => (
            <div key={d.teacher} className="flex items-center gap-1.5 text-sm">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: CATEGORICAL_COLORS[i % CATEGORICAL_COLORS.length] }}
              />
              <span className="text-slate-700">{d.teacher}</span>
              <span className="text-slate-400">
                {d.count} ({total ? Math.round((d.count / total) * 100) : 0}%)
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
