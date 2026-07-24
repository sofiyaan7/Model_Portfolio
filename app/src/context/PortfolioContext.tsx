import { createContext, useContext, useMemo, type ReactNode } from "react";
import { usePortfolioDataset } from "@/hooks/usePortfolioDataset";
import { useDashboardFilters, type DashboardFilters } from "@/hooks/useDashboardFilters";
import { useSelectedDateData } from "@/hooks/useSelectedDateData";
import { useLiveFundNAVs } from "@/hooks/useLiveFundNAVs";
import { useFundLookupNames } from "@/hooks/useFundLookupNames";
import { mergeLiveNAV } from "@/services/portfolioService";
import type {
  AMFILiveNAV,
  NAVDataPoint,
  PortfolioDataset,
  PortfolioHolding,
  SummaryMetrics,
} from "@/types/portfolio";

interface PortfolioContextValue {
  dataset: PortfolioDataset | null;
  loading: boolean;
  error: string | null;
  filters: DashboardFilters;
  navPoint: NAVDataPoint | undefined;
  holdings: PortfolioHolding[];
  summary: SummaryMetrics | null;
  liveNavByIsin: Map<string, AMFILiveNAV>;
  liveNavLoading: boolean;
  liveNavError: string | null;
  liveNavAsOfDate: string | null;
  fundLookupNamesByIsin: Map<string, string>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { dataset, loading, error } = usePortfolioDataset();
  const filters = useDashboardFilters(dataset);
  const { navPoint, holdings: rawHoldings, summary } = useSelectedDateData(dataset, filters.selectedDate);
  const {
    navByIsin: liveNavByIsin,
    loading: liveNavLoading,
    error: liveNavError,
    asOfDate: liveNavAsOfDate,
  } = useLiveFundNAVs();
  const fundLookupNamesByIsin = useFundLookupNames();

  const holdings = useMemo(
    () => mergeLiveNAV(rawHoldings, liveNavByIsin),
    [rawHoldings, liveNavByIsin],
  );

  return (
    <PortfolioContext.Provider
      value={{
        dataset,
        loading,
        error,
        filters,
        navPoint,
        holdings,
        summary,
        liveNavByIsin,
        liveNavLoading,
        liveNavError,
        liveNavAsOfDate,
        fundLookupNamesByIsin,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error("usePortfolio must be used within a PortfolioProvider");
  }
  return ctx;
}
