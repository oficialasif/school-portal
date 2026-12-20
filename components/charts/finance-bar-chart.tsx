"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function FinanceBarChart({
  data,
}: {
  data: { name: string; amount: number }[];
}) {
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(64, 81, 78, 0.1)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: "#667371" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#667371" }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <Tooltip
            cursor={{ fill: "rgba(17, 153, 158, 0.06)" }}
            contentStyle={{
              borderRadius: "8px",
              border: "1px solid rgba(64, 81, 78, 0.14)",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="amount" fill="var(--brand-primary)" radius={[6, 6, 0, 0]} maxBarSize={56} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
