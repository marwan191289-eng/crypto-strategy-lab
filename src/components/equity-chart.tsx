import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useI18n } from "@/lib/i18n";
import { day, number } from "@/lib/format";
import type { EquityPoint } from "@/lib/strategy";

export function EquityChart({ points, height = 280 }: { points: EquityPoint[]; height?: number }) {
  const { t } = useI18n();
  const id = useId().replace(/:/g, "");
  return (
    <div className="w-full" style={{ height }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.32} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
          <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={42} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickFormatter={(value: number) => String(new Date(value * 1000).getUTCFullYear())} />
          <YAxis tickLine={false} axisLine={false} width={42} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} domain={["auto", "auto"]} />
          <Tooltip
            contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }}
            labelStyle={{ color: "var(--muted-foreground)" }}
            labelFormatter={(value) => day(Number(value), t.months)}
            formatter={(value) => [number(Number(value), 2), t.equityCurve]}
          />
          <Area type="monotone" dataKey="equity" stroke="var(--primary)" strokeWidth={2.5} fill={`url(#${id})`} dot={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
