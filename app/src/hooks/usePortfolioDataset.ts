import { useEffect, useState } from "react";
import { getPortfolioDataset } from "@/services/portfolioService";
import type { PortfolioDataset } from "@/types/portfolio";

interface UsePortfolioDatasetResult {
  dataset: PortfolioDataset | null;
  loading: boolean;
  error: string | null;
}

/** Loads the full parsed dataset (NAV history, weights, fund master) once
 *  and shares it across the app via portfolioService's internal cache. */
export function usePortfolioDataset(): UsePortfolioDatasetResult {
  const [dataset, setDataset] = useState<PortfolioDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getPortfolioDataset()
      .then((data) => {
        if (!cancelled) setDataset(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load portfolio data");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { dataset, loading, error };
}
