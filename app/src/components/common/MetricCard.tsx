import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  subLabel?: string;
  value: string;
  icon: LucideIcon;
  trendPct?: number;
  hint?: string;
}

export function MetricCard({ label, subLabel, value, icon: Icon, trendPct, hint }: MetricCardProps) {
  const isPositive = trendPct !== undefined && trendPct >= 0;

  return (
    <Card className="border-border/80 shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-3 px-5 py-4">
        <div className="flex flex-col gap-1.5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            {subLabel && (
              <p className="text-[10px] text-muted-foreground/70">{subLabel}</p>
            )}
          </div>
          <p className="text-2xl font-semibold tabular-nums text-foreground">
            {value}
          </p>
          {trendPct !== undefined ? (
            <div
              className={cn(
                "flex items-center gap-1 text-xs font-medium tabular-nums",
                isPositive ? "text-positive" : "text-destructive",
              )}
            >
              {isPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {Math.abs(trendPct).toFixed(2)}%
            </div>
          ) : hint ? (
            <p className="text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
          <Icon className="h-4.5 w-4.5" strokeWidth={2} />
        </div>
      </CardContent>
    </Card>
  );
}
