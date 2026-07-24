import { useEffect, useState } from "react";
import { getFundLookupNamesByIsin } from "@/services/fundLookupService";

/** Loads the ISIN -> exact-name map from fund-lookup-4 once per session,
 *  used to build correctly-spelled deep links to that site's fund pages. */
export function useFundLookupNames(): Map<string, string> {
  const [namesByIsin, setNamesByIsin] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    let cancelled = false;
    getFundLookupNamesByIsin()
      .then((map) => {
        if (!cancelled) setNamesByIsin(map);
      })
      .catch(() => {
        // Non-critical: fund links just fall back to our own scheme name.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return namesByIsin;
}
