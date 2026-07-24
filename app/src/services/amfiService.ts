import type { AMFILiveNAV } from "@/types/portfolio";

const AMFI_NAV_URL = "/api/amfi-nav";

/** Parses an AMFI-style date like "21-Jul-2026" into ISO yyyy-MM-dd. */
function parseAMFIDate(value: string): string {
  const months: Record<string, string> = {
    Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
    Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
  };
  const [day, mon, year] = value.trim().split("-");
  const month = months[mon];
  if (!day || !month || !year) {
    throw new Error(`Unable to parse AMFI date: ${value}`);
  }
  return `${year}-${month}-${day.padStart(2, "0")}`;
}

/**
 * Parses AMFI's NAVAll.txt feed. Each data row is semicolon-delimited:
 * Scheme Code;ISIN Div Payout/ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date
 * Section headers (AMC names, category names) and blank lines are interspersed
 * and have no semicolons, so they're skipped.
 */
export function parseAMFINavAll(text: string): AMFILiveNAV[] {
  const rows: AMFILiveNAV[] = [];
  for (const line of text.split("\n")) {
    const fields = line.split(";");
    if (fields.length < 6) continue;
    const [schemeCode, isinGrowth, isinReinvest, schemeName, navRaw, dateRaw] = fields.map((f) => f.trim());
    const nav = Number(navRaw);
    if (!schemeCode || Number.isNaN(nav)) continue;

    let date: string;
    try {
      date = parseAMFIDate(dateRaw);
    } catch {
      continue;
    }

    for (const isin of [isinGrowth, isinReinvest]) {
      if (isin && isin !== "-") {
        rows.push({ isin, schemeCode, schemeName, nav, date });
      }
    }
  }
  return rows;
}

let liveNavPromise: Promise<Map<string, AMFILiveNAV>> | null = null;

/** Fetches today's AMFI NAV feed once per session and indexes it by ISIN. */
export function getLiveFundNAVs(): Promise<Map<string, AMFILiveNAV>> {
  if (!liveNavPromise) {
    liveNavPromise = (async () => {
      const res = await fetch(AMFI_NAV_URL);
      if (!res.ok) {
        throw new Error(`Failed to fetch AMFI NAV feed: ${res.status}`);
      }
      const text = await res.text();
      const rows = parseAMFINavAll(text);
      return new Map(rows.map((r) => [r.isin, r]));
    })();
  }
  return liveNavPromise;
}
