import {
  BarChart3,
  Landmark,
  Percent,
  TrendingUp,
  Target,
} from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPercent } from "@/lib/format";
import type { SummaryMetrics } from "@/types/portfolio";

interface SummaryCardsProps {
  summary: SummaryMetrics | null;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  if (!summary) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-[102px] rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
      <MetricCard
        label="Portfolio Return (1Y)"
        value={formatPercent(summary.portfolioReturnPct)}
        trendPct={summary.portfolioReturnPct}
        icon={TrendingUp}
      />
      <MetricCard
        label="Benchmark Return (1Y)"
        subLabel="Nifty 50"
        value={formatPercent(summary.benchmarkReturnPct)}
        trendPct={summary.benchmarkReturnPct}
        icon={BarChart3}
      />
      <MetricCard
        label="Excess Return"
        value={formatPercent(summary.alphaPct)}
        trendPct={summary.alphaPct}
        icon={Target}
      />
      <MetricCard
        label="Current NAV"
        value={summary.currentNAV.toFixed(2)}
        hint={`as of ${summary.asOfDate}`}
        icon={Percent}
      />
      <MetricCard
        label="Since Inception Return"
        value={formatPercent(summary.sinceInceptionReturnPct)}
        trendPct={summary.sinceInceptionReturnPct}
        icon={Landmark}
      />
    </div>
  );
}
