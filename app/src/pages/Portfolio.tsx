import { Map, PieChart, BarChart4, History } from "lucide-react";
import { PlaceholderCard } from "@/components/common/PlaceholderCard";
import { ModelPortfolioSection } from "@/components/dashboard/ModelPortfolioSection";
import { usePortfolio } from "@/context/PortfolioContext";

export function Portfolio() {
  const { dataset, liveNavByIsin, fundLookupNamesByIsin } = usePortfolio();

  return (
    <div className="flex flex-col gap-6">
      <ModelPortfolioSection
        dataset={dataset}
        liveNavByIsin={liveNavByIsin}
        fundLookupNamesByIsin={fundLookupNamesByIsin}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PlaceholderCard
          title="Holdings Map"
          description="Visual map of stock-level holdings across the portfolio."
          icon={Map}
        />
        <PlaceholderCard
          title="Category-wise Allocation"
          description="Allocation breakdown by fund category over time."
          icon={PieChart}
        />
        <PlaceholderCard
          title="Category-wise Quantile of Fund"
          description="Quantile ranking of each fund within its category."
          icon={BarChart4}
        />
        <PlaceholderCard
          title="Historical Portfolio Analysis"
          description="Allocation history, sector changes, category changes and weight evolution."
          icon={History}
        />
      </div>
    </div>
  );
}
