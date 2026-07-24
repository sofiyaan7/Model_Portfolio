const FUND_LOOKUP_BASE_URL = "https://fund-lookup-4.vercel.app";
const FUND_META_URL = `${FUND_LOOKUP_BASE_URL}/fundMeta.json`;

interface FundLookupMeta {
  funds: Record<string, { isin?: string }>;
}

let namesByIsinPromise: Promise<Map<string, string>> | null = null;

/** Fetches fund-lookup-4's fund master once and indexes it by ISIN, so we
 *  can link to a fund using *their* exact scheme-name spelling (which
 *  differs from ours, e.g. "Bandhan Flexi Cap Gr" vs "Bandhan Flexi Cap
 *  Fund-Reg(G)") — their site's route is an exact string match on that name. */
function getNamesByIsin(): Promise<Map<string, string>> {
  if (!namesByIsinPromise) {
    namesByIsinPromise = (async () => {
      const res = await fetch(FUND_META_URL);
      if (!res.ok) {
        throw new Error(`Failed to fetch fund lookup meta: ${res.status}`);
      }
      const data: FundLookupMeta = await res.json();
      const map = new Map<string, string>();
      for (const [name, info] of Object.entries(data.funds)) {
        if (info.isin) map.set(info.isin, name);
      }
      return map;
    })();
  }
  return namesByIsinPromise;
}

export function getFundLookupNamesByIsin(): Promise<Map<string, string>> {
  return getNamesByIsin();
}

/** Builds a fund-lookup-4 URL for a fund, preferring their exact scheme
 *  name (matched by ISIN) and falling back to our own scheme name if the
 *  fund isn't in their master (best-effort — may not resolve on their site). */
export function buildFundLookupUrl(
  isin: string,
  fallbackSchemeName: string,
  namesByIsin: Map<string, string>,
): string {
  const name = namesByIsin.get(isin) ?? fallbackSchemeName;
  return `${FUND_LOOKUP_BASE_URL}/fund/${encodeURIComponent(name)}`;
}
