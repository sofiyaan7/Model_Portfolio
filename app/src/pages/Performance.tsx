import { useMemo } from "react";
import { ListChecks, ArrowLeftRight } from "lucide-react";
import { PlaceholderCard } from "@/components/common/PlaceholderCard";
import { MetricTimeSeriesChart } from "@/components/dashboard/MetricTimeSeriesChart";
import {
  computeReturnComparisonSeries,
  computeRollingBetaSeries,
  computeRollingExcessReturnSeries,
} from "@/services/portfolioService";
import { usePortfolio } from "@/context/PortfolioContext";

export function Performance() {
  const { dataset, loading } = usePortfolio();

  const returnComparison = useMemo(
    () =>
      dataset ? computeReturnComparisonSeries(dataset.navHistory, dataset.nifty500History) : [],
    [dataset],
  );
  const rollingBeta = useMemo(
    () => (dataset ? computeRollingBetaSeries(dataset.navHistory) : []),
    [dataset],
  );
  const rollingExcessReturn = useMemo(
    () => (dataset ? computeRollingExcessReturnSeries(dataset.navHistory) : []),
    [dataset],
  );

  return (
    <div className="flex flex-col gap-6">
      <MetricTimeSeriesChart
        title="Return Comparison"
        description="Cumulative return since inception — AR portfolio vs Nifty 50 vs Nifty 500."
        data={returnComparison}
        loading={loading}
        valueFormat="percent"
        referenceValue={0}
        series={[
          { key: "arReturnPct", name: "AR Portfolio", color: "var(--chart-1)" },
          { key: "nifty50ReturnPct", name: "Nifty 50", color: "var(--chart-3)" },
          { key: "nifty500ReturnPct", name: "Nifty 500", color: "var(--chart-2)" },
        ]}
      />

      <MetricTimeSeriesChart
        title="Beta"
        description="Rolling ~1-year beta of the AR portfolio against Nifty 50."
        data={rollingBeta}
        loading={loading}
        valueFormat="number"
        referenceValue={1}
        series={[{ key: "value", name: "Beta (1Y rolling)", color: "var(--chart-1)" }]}
      />

      <MetricTimeSeriesChart
        title="Excess Return"
        description="Rolling trailing-1-year return of the AR portfolio minus Nifty 50."
        data={rollingExcessReturn}
        loading={loading}
        valueFormat="percent"
        referenceValue={0}
        series={[{ key: "value", name: "Excess Return (1Y rolling)", color: "var(--chart-1)" }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PlaceholderCard
          title="Other Statistics"
          description="Sharpe ratio, standard deviation, drawdown and more."
          icon={ListChecks}
        />
        <PlaceholderCard
          title="Net Flow in Funds"
          description="Inflows and outflows across underlying funds over time."
          icon={ArrowLeftRight}
        />
      </div>
    </div>
  );
}
