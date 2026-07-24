import { SummaryCards } from "@/components/dashboard/SummaryCards";
import { NAVChart } from "@/components/dashboard/NAVChart";
import { HoldingsTable } from "@/components/dashboard/HoldingsTable";
import { usePortfolio } from "@/context/PortfolioContext";

export function Overview() {
  const { dataset, loading, holdings, summary, filters, fundLookupNamesByIsin } = usePortfolio();

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards summary={summary} />
      <NAVChart
        data={dataset?.navHistory ?? []}
        selectedDate={filters.selectedDate}
        loading={loading}
      />
      <HoldingsTable holdings={holdings} loading={loading} fundLookupNamesByIsin={fundLookupNamesByIsin} />
    </div>
  );
}
