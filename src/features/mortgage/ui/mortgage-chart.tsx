"use client";

import {
  Bar,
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
import type { MortgageYearRow } from "../domain/mortgage";

export function MortgageChart({ rows }: { readonly rows: readonly MortgageYearRow[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={[...rows]} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="year" tickLine={false} stroke="#64748b" fontSize={12} />
          <YAxis
            yAxisId="left"
            tickFormatter={formatEurCompact}
            tickLine={false}
            stroke="#64748b"
            fontSize={12}
            width={72}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tickFormatter={formatEurCompact}
            tickLine={false}
            stroke="#64748b"
            fontSize={12}
            width={72}
          />
          <Tooltip
            formatter={(value) => formatEur(Number(value))}
            labelFormatter={(label) => `Año ${label}`}
            contentStyle={{ borderRadius: 8, borderColor: "#cbd5e1" }}
          />
          <Legend wrapperStyle={{ fontSize: 13 }} />
          <Bar
            yAxisId="left"
            dataKey="principal"
            name="Capital amortizado"
            stackId="paid"
            fill="#047857"
            isAnimationActive={false}
          />
          <Bar
            yAxisId="left"
            dataKey="interest"
            name="Intereses"
            stackId="paid"
            fill="#f59e0b"
            isAnimationActive={false}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="remaining"
            name="Capital pendiente (eje derecho)"
            stroke="#334155"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
