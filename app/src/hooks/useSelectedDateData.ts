import { useMemo } from "react";
import {
  getHoldingsForDateSync,
  getNAVForDateSync,
  getSummaryMetricsSync,
} from "@/services/portfolioService";
import type { PortfolioDataset } from "@/types/portfolio";

/** Derives the NAV point, holdings and summary metrics for the selected
 *  date from the already-loaded dataset. Pure/synchronous so it re-derives
 *  instantly whenever the date changes, no re-fetching involved. */
export function useSelectedDateData(dataset: PortfolioDataset | null, date: string | null) {
  return useMemo(() => {
    if (!dataset || !date) {
      return { navPoint: undefined, holdings: [], summary: null };
    }
    return {
      navPoint: getNAVForDateSync(dataset.navHistory, date),
      holdings: getHoldingsForDateSync(dataset, date),
      summary: getSummaryMetricsSync(dataset.navHistory, date),
    };
  }, [dataset, date]);
}
