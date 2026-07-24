import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateShort, formatDateLong, formatNumber } from "@/lib/format";
import type { NAVDataPoint } from "@/types/portfolio";

interface NAVChartProps {
  data: NAVDataPoint[];
  selectedDate: string | null;
  loading?: boolean;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3.5 py-2.5 text-xs shadow-lg">
      <p className="mb-1.5 font-medium text-popover-foreground">
        {label ? formatDateLong(label) : ""}
      </p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: p.color }}
            />
            {p.name}
          </span>
          <span className="font-medium tabular-nums text-popover-foreground">
            {formatNumber(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function NAVChart({ data, selectedDate, loading }: NAVChartProps) {
  const selectedPoint = useMemo(
    () => data.find((p) => p.date === selectedDate),
    [data, selectedDate],
  );

  // Keep the brush window focused on the trailing ~3 years by default so the
  // chart isn't overwhelming on first paint, while full history stays
  // reachable by dragging the brush out.
  const defaultStartIndex = Math.max(0, data.length - 365 * 3);

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-semibold">
          NAV History
        </CardTitle>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--chart-1)]" />
            Portfolio
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--chart-3)]" />
            Nifty 50
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {loading || data.length === 0 ? (
          <Skeleton className="h-[380px] w-full rounded-lg" />
        ) : (
          <ResponsiveContainer width="100%" height={380}>
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="navPortfolio" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={{ stroke: "var(--border)" }}
                minTickGap={48}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="portfolioNAV"
                name="Portfolio"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill="url(#navPortfolio)"
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="benchmarkNAV"
                name="Nifty 50"
                stroke="var(--chart-3)"
                strokeWidth={1.75}
                fill="transparent"
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
              {selectedPoint && (
                <ReferenceDot
                  x={selectedPoint.date}
                  y={selectedPoint.portfolioNAV}
                  r={5}
                  fill="var(--accent)"
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              )}
              <Brush
                dataKey="date"
                height={26}
                travellerWidth={8}
                startIndex={defaultStartIndex}
                stroke="var(--chart-1)"
                fill="var(--secondary)"
                tickFormatter={formatDateShort}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
