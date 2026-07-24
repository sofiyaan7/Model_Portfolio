import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateShort, formatDateLong, formatNumber, formatPercent } from "@/lib/format";

export interface TimeSeriesDef {
  key: string;
  name: string;
  color: string;
  /** Fills the area under the first series only, matching the NAV chart's look. */
  fill?: boolean;
}

interface MetricTimeSeriesChartProps<T extends { date: string }> {
  title: string;
  description?: string;
  data: T[];
  series: TimeSeriesDef[];
  loading?: boolean;
  /** "percent" appends % in the tooltip/axis; "number" (e.g. Beta) doesn't. */
  valueFormat?: "percent" | "number";
  /** Draws a horizontal reference line at this value (e.g. 0% or Beta = 1). */
  referenceValue?: number;
  height?: number;
}

function formatValue(v: number, format: "percent" | "number") {
  return format === "percent" ? formatPercent(v) : formatNumber(v);
}

function ChartTooltip({
  active,
  payload,
  label,
  valueFormat,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
  valueFormat: "percent" | "number";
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
            <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="font-medium tabular-nums text-popover-foreground">
            {formatValue(p.value, valueFormat)}
          </span>
        </div>
      ))}
    </div>
  );
}

/** A NAV-chart-styled area/line time series for any set of metrics (returns,
 *  rolling beta, rolling excess return, ...) sharing one X-axis date domain. */
export function MetricTimeSeriesChart<T extends { date: string }>({
  title,
  description,
  data,
  series,
  loading,
  valueFormat = "percent",
  referenceValue,
  height = 340,
}: MetricTimeSeriesChartProps<T>) {
  const defaultStartIndex = Math.max(0, data.length - 365 * 3);
  const gradientId = `metricFill-${title.replace(/\s+/g, "")}`;

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {loading || data.length === 0 ? (
          <Skeleton className="w-full rounded-lg" style={{ height }} />
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={series[0].color} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={series[0].color} stopOpacity={0} />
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
                tickFormatter={(v: number) => formatValue(v, valueFormat)}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip content={<ChartTooltip valueFormat={valueFormat} />} />
              {referenceValue !== undefined && (
                <ReferenceLine
                  y={referenceValue}
                  stroke="var(--muted-foreground)"
                  strokeDasharray="4 4"
                  strokeOpacity={0.6}
                />
              )}
              {series.map((s, i) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={i === 0 ? 2 : 1.75}
                  fill={i === 0 ? `url(#${gradientId})` : "transparent"}
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              ))}
              <Brush
                dataKey="date"
                height={26}
                travellerWidth={8}
                startIndex={defaultStartIndex}
                stroke={series[0].color}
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
