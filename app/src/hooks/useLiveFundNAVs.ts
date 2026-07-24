import { useEffect, useState } from "react";
import { getLiveFundNAVs } from "@/services/amfiService";
import type { AMFILiveNAV } from "@/types/portfolio";

interface UseLiveFundNAVsResult {
  navByIsin: Map<string, AMFILiveNAV>;
  loading: boolean;
  error: string | null;
  asOfDate: string | null;
}

/** Fetches live per-fund NAVs from AMFI (proxied via the dev server, see
 *  vite.config.ts) and indexes them by ISIN for use alongside the
 *  Excel-derived weights. */
export function useLiveFundNAVs(): UseLiveFundNAVsResult {
  const [navByIsin, setNavByIsin] = useState<Map<string, AMFILiveNAV>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getLiveFundNAVs()
      .then((map) => {
        if (!cancelled) setNavByIsin(map);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load AMFI NAV data");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const asOfDate = navByIsin.values().next().value?.date ?? null;

  return { navByIsin, loading, error, asOfDate };
}
