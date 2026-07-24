/** Core domain types for the AR Model Portfolio dashboard. */

export interface NAVDataPoint {
  date: string; // ISO yyyy-MM-dd
  portfolioNAV: number;
  benchmarkNAV: number;
}

/** A single day's index level, used for the Nifty 500 series. */
export interface IndexDataPoint {
  date: string; // ISO yyyy-MM-dd
  value: number;
}

/** A fund's disclosed benchmark index (from SD_Benchmark Index / SD_Benchmark
 *  Type = "Primary"), matched by ISIN. We only have the index name here —
 *  no historical NAV/TRI series exists for most of these indices yet. */
export interface FundBenchmark {
  isin: string;
  schemeName: string;
  benchmarkIndexName: string;
}

export type RiskLevel = "Low" | "Moderate" | "High" | "Very High";

export interface FundWeight {
  schemeName: string;
  isin: string;
  date: string; // ISO yyyy-MM-dd
  weight: number; // percentage, 0-100
}

/** Master reference data for a fund. Category/AMC are derived from scheme
 *  name; expense ratio, risk and AUM are placeholders until a real fund
 *  master data source is connected. */
export interface FundInfo {
  schemeName: string;
  isin: string;
  amc: string;
  category: string;
  expenseRatio: number;
  riskLevel: RiskLevel;
  aumCr: number;
}

/** The contiguous stint during which a fund has been held in the portfolio,
 *  around a given "as of" date — i.e. from when it was added up to when it
 *  was dropped, or to today if it's still an active holding. */
export interface HoldingPeriod {
  from: string; // ISO yyyy-MM-dd — first rebalance date the fund appears at
  to: string; // ISO yyyy-MM-dd — last rebalance date held, or today if active
  isActive: boolean; // still held as of the latest rebalance
}

/** A single row of the holdings table / allocation breakdown for a date. */
export interface PortfolioHolding {
  schemeName: string;
  isin: string;
  amc: string;
  category: string;
  weight: number;
  nav: number;
  returnPct: number;
  /** Whether `nav` is a live figure fetched from AMFI or a placeholder. */
  navSource: "amfi" | "placeholder";
  holdingPeriod: HoldingPeriod;
  /** All returns below are computed over `holdingPeriod` (the fund's own
   *  tenure in the portfolio), so they're directly comparable to `returnPct`. */
  arPortfolioReturnPct: number;
  nifty50ReturnPct: number;
  nifty500ReturnPct: number | null;
  ownBenchmarkName: string | null;
  ownBenchmarkReturnPct: number | null;
}

/** A fund's live NAV as published by AMFI, matched by ISIN. */
export interface AMFILiveNAV {
  isin: string;
  schemeCode: string;
  schemeName: string;
  nav: number;
  date: string; // ISO yyyy-MM-dd, as published by AMFI
}

export interface SummaryMetrics {
  portfolioReturnPct: number;
  benchmarkReturnPct: number;
  alphaPct: number;
  currentNAV: number;
  portfolioValue: number;
  sinceInceptionReturnPct: number;
  asOfDate: string;
}

export interface PortfolioDataset {
  navHistory: NAVDataPoint[];
  weights: FundWeight[];
  funds: FundInfo[];
  nifty500History: IndexDataPoint[];
  fundBenchmarks: FundBenchmark[];
  /** Daily TRI history for the disclosed primary benchmark indices, keyed by
   *  exact index name. Covers NSE-family indices only — see FundBenchmark. */
  benchmarkIndexHistory: Record<string, IndexDataPoint[]>;
}
