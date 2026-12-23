"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatEur, formatEurCompact } from "@/lib/format";
import { describeTerm } from "@/lib/term";
import type { YearRow } from "../domain/compound-interest";

export function CompoundInterestChart({
  rows,
  showReal,
}: {
  readonly rows: readonly YearRow[];
  readonly showReal: boolean;
}) {
  const data = rows.map((r) => ({
    // Position on the axis in years, so a partial last year (e.g. 18 months -> 1,5) is placed right.
    year: r.months / 12,
    balance: r.balance,
    contributed: r.contributed,
    real: r.realBalance,
  }));

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="year"
            type="number"
            domain={[0, "dataMax"]}
            allowDecimals={false}
            tickLine={false}
            stroke="#64748b"
            fontSize={12}
            label={{
              value: "Año",
              position: "insideBottomRight",
              offset: -2,
              fill: "#64748b",
              fontSize: 12,
            }}
          />
          <YAxis
            tickFormatter={formatEurCompact}
            tickLine={false}
            stroke="#64748b"
            fontSize={12}
            width={72}
          />
          <Tooltip
            formatter={(value) => formatEur(Number(value))}
            labelFormatter={(label) => {
              const months = Math.round(Number(label) * 12);
              return months === 0 ? "Inicio" : describeTerm(months);
            }}
            contentStyle={{ borderRadius: 8, borderColor: "#cbd5e1" }}
          />
          <Legend wrapperStyle={{ fontSize: 13 }} />
          <Area
            type="monotone"
            dataKey="balance"
            name="Capital acumulado"
            stroke="#047857"
            fill="#a7f3d0"
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="contributed"
            name="Total aportado"
            stroke="#475569"
            fill="#cbd5e1"
            strokeWidth={2}
            isAnimationActive={false}
          />
          {showReal && (
            <Line
              type="monotone"
              dataKey="real"
              name="Capital en euros de hoy"
              stroke="#b45309"
              strokeDasharray="6 4"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
