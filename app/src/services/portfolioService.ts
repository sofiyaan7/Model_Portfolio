import {
  loadBenchmarkIndexHistory,
  loadNifty500History,
  loadWorkbook,
  parseFundBenchmarks,
  parseFundCategories,
  parseNAVHistory,
  parsePortfolioWeights,
} from "./excelParser";
import type {
  AMFILiveNAV,
  FundInfo,
  FundWeight,
  HoldingPeriod,
  IndexDataPoint,
  NAVDataPoint,
  PortfolioDataset,
  PortfolioHolding,
  RiskLevel,
  SummaryMetrics,
} from "@/types/portfolio";

const NAV_WORKBOOK_URL = "/data/nav-history.xlsx";
const WEIGHTS_WORKBOOK_URL = "/data/portfolio-weights.xlsx";
const BENCHMARK_WORKBOOK_URL = "/data/fund-benchmarks.xlsx";
const CATEGORY_WORKBOOK_URL = "/data/fund-categories.xlsx";
const NIFTY500_HISTORY_URL = "/data/nifty500-history.json";
const BENCHMARK_INDEX_HISTORY_URL = "/data/benchmark-index-history.json";

/** Base notional investment used to translate the NAV index (base 100)
 *  into a "Portfolio Value" until a real AUM/holdings-value feed is wired up. */
const NOTIONAL_BASE_INVESTMENT = 10_000_000; // INR 1 crore

const KNOWN_AMCS = [
  "Aditya BSL",
  "Axis",
  "Bandhan",
  "Franklin India",
  "HDFC",
  "ICICI Prudential",
  "Invesco India",
  "Nippon India",
  "SBI",
  "Sundaram",
  "UTI",
  "Kotak",
  "Motilal Oswal",
  "Mirae Asset",
  "DSP",
  "Tata",
  "Quant",
  "PGIM India",
  "Parag Parikh",
];

const CATEGORY_PATTERNS: Array<{ pattern: RegExp; category: string }> = [
  { pattern: /large\s*&\s*mid\s*cap/i, category: "Large & Mid Cap" },
  { pattern: /multi\s*cap/i, category: "Multi Cap" },
  { pattern: /flexi\s*cap/i, category: "Flexi Cap" },
  { pattern: /large\s*cap/i, category: "Large Cap" },
  { pattern: /mid\s*cap/i, category: "Mid Cap" },
  { pattern: /small\s*cap/i, category: "Small Cap" },
  { pattern: /focused/i, category: "Focused" },
  { pattern: /value/i, category: "Value" },
  { pattern: /contra/i, category: "Contra" },
  { pattern: /elss|tax\s*saver/i, category: "ELSS" },
];

function deriveAMC(schemeName: string): string {
  const match = KNOWN_AMCS.find((amc) =>
    schemeName.toLowerCase().startsWith(amc.toLowerCase()),
  );
  return match ?? schemeName.split(" ")[0];
}

/** Falls back to a name-pattern guess only when the fund isn't found in the
 *  categories workbook (see resolveCategory, which is what's actually used
 *  everywhere a fund's category is needed). */
function deriveCategory(schemeName: string): string {
  const match = CATEGORY_PATTERNS.find((p) => p.pattern.test(schemeName));
  return match?.category ?? "Diversified Equity";
}

function resolveCategory(
  isin: string,
  schemeName: string,
  categoriesByIsin: Map<string, string>,
): string {
  return categoriesByIsin.get(isin) ?? deriveCategory(schemeName);
}

/** Simple deterministic string hash -> [0, 1) used to derive stable
 *  placeholder metrics (expense ratio, risk, AUM) per fund. */
function hashUnit(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % 1000) / 1000;
}

function deriveRiskLevel(unit: number): RiskLevel {
  if (unit < 0.15) return "Moderate";
  if (unit < 0.75) return "High";
  return "Very High";
}

function buildFundInfo(schemeName: string, isin: string, categoriesByIsin: Map<string, string>): FundInfo {
  const unit = hashUnit(isin || schemeName);
  return {
    schemeName,
    isin,
    amc: deriveAMC(schemeName),
    category: resolveCategory(isin, schemeName, categoriesByIsin),
    expenseRatio: Number((0.45 + unit * 1.35).toFixed(2)),
    riskLevel: deriveRiskLevel(unit),
    aumCr: Math.round(800 + unit * 22000),
  };
}

let datasetPromise: Promise<PortfolioDataset> | null = null;

/** Loads and parses both Excel workbooks once, caching the result for the
 *  lifetime of the session. Swap this out for an API call later without
 *  touching any consuming component. */
export function getPortfolioDataset(): Promise<PortfolioDataset> {
  if (!datasetPromise) {
    datasetPromise = (async () => {
      const [navWb, weightsWb, benchmarkWb, categoryWb, nifty500History, benchmarkIndexHistory] = await Promise.all([
        loadWorkbook(NAV_WORKBOOK_URL),
        loadWorkbook(WEIGHTS_WORKBOOK_URL),
        loadWorkbook(BENCHMARK_WORKBOOK_URL),
        loadWorkbook(CATEGORY_WORKBOOK_URL),
        loadNifty500History(NIFTY500_HISTORY_URL),
        loadBenchmarkIndexHistory(BENCHMARK_INDEX_HISTORY_URL),
      ]);

      const navHistory = parseNAVHistory(navWb);
      const weights = parsePortfolioWeights(weightsWb);
      const fundBenchmarks = parseFundBenchmarks(benchmarkWb);
      const categoriesByIsin = parseFundCategories(categoryWb);

      const fundsByIsin = new Map<string, FundInfo>();
      for (const w of weights) {
        const key = w.isin || w.schemeName;
        if (!fundsByIsin.has(key)) {
          fundsByIsin.set(key, buildFundInfo(w.schemeName, w.isin, categoriesByIsin));
        }
      }

      return {
        navHistory,
        weights,
        funds: Array.from(fundsByIsin.values()),
        nifty500History,
        fundBenchmarks,
        benchmarkIndexHistory,
      } satisfies PortfolioDataset;
    })();
  }
  return datasetPromise;
}

export async function getNAVHistory(): Promise<NAVDataPoint[]> {
  return (await getPortfolioDataset()).navHistory;
}

export async function getFundsMaster(): Promise<FundInfo[]> {
  return (await getPortfolioDataset()).funds;
}

/** All distinct rebalance dates present in the weights sheet, ascending. */
export async function getRebalanceDates(): Promise<string[]> {
  const { weights } = await getPortfolioDataset();
  return Array.from(new Set(weights.map((w) => w.date))).sort();
}

/** All distinct dates present in the NAV history, ascending. */
export async function getAvailableNAVDates(): Promise<string[]> {
  const { navHistory } = await getPortfolioDataset();
  return navHistory.map((p) => p.date);
}

export function findLatestOnOrBefore(dates: string[], target: string): string | undefined {
  let result: string | undefined;
  for (const d of dates) {
    if (d <= target) result = d;
    else break;
  }
  return result;
}

/** Finds the NAV point exactly on `date`, or the closest available date at
 *  or before it. */
export function getNAVForDateSync(
  navHistory: NAVDataPoint[],
  date: string,
): NAVDataPoint | undefined {
  const exact = navHistory.find((p) => p.date === date);
  if (exact) return exact;
  const dates = navHistory.map((p) => p.date);
  const nearest = findLatestOnOrBefore(dates, date);
  return navHistory.find((p) => p.date === nearest);
}

export async function getNAVForDate(
  date: string,
): Promise<NAVDataPoint | undefined> {
  const { navHistory } = await getPortfolioDataset();
  return getNAVForDateSync(navHistory, date);
}

function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Indexes which funds (by ISIN, or scheme name if ISIN is blank) were held
 *  at each rebalance date, so holding stints can be walked in either
 *  direction from any given date. */
function buildPresenceIndex(weights: FundWeight[]): {
  rebalanceDates: string[];
  presentAt: Map<string, Set<string>>;
} {
  const rebalanceDates = Array.from(new Set(weights.map((w) => w.date))).sort();
  const presentAt = new Map<string, Set<string>>(rebalanceDates.map((d) => [d, new Set<string>()]));
  for (const w of weights) {
    presentAt.get(w.date)!.add(w.isin || w.schemeName);
  }
  return { rebalanceDates, presentAt };
}

/** Finds the contiguous stint (around `effectiveDate`) during which a fund
 *  was continuously held: from the rebalance it was added, to the last
 *  rebalance it was still held — or to today if it's still an active
 *  holding as of the most recent rebalance. */
function computeHoldingPeriod(
  rebalanceDates: string[],
  presentAt: Map<string, Set<string>>,
  key: string,
  effectiveDate: string,
): HoldingPeriod {
  const idx = rebalanceDates.indexOf(effectiveDate);

  let startIdx = idx;
  while (startIdx > 0 && presentAt.get(rebalanceDates[startIdx - 1])!.has(key)) {
    startIdx--;
  }

  let endIdx = idx;
  while (endIdx < rebalanceDates.length - 1 && presentAt.get(rebalanceDates[endIdx + 1])!.has(key)) {
    endIdx++;
  }

  const isActive = endIdx === rebalanceDates.length - 1;
  return {
    from: rebalanceDates[startIdx],
    to: isActive ? todayISO() : rebalanceDates[endIdx],
    isActive,
  };
}

function getIndexValueAtOrBefore(series: IndexDataPoint[], date: string): number | undefined {
  const dates = series.map((p) => p.date);
  const nearest = findLatestOnOrBefore(dates, date);
  return series.find((p) => p.date === nearest)?.value;
}

function daysBetween(startISO: string, endISO: string): number {
  const [y1, m1, d1] = startISO.split("-").map(Number);
  const [y2, m2, d2] = endISO.split("-").map(Number);
  const start = Date.UTC(y1, m1 - 1, d1);
  const end = Date.UTC(y2, m2 - 1, d2);
  return Math.round((end - start) / 86_400_000);
}

/** Annualized (CAGR) return between two points over a real elapsed period.
 *  Falls back to the plain point-to-point return for same-day periods,
 *  where annualizing is undefined. */
function cagrReturn(start: number, end: number, fromDate: string, toDate: string): number {
  if (!start) return 0;
  const days = daysBetween(fromDate, toDate);
  if (days <= 0) return pctReturn(start, end);
  const years = days / 365;
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

/** Portfolio holdings (weights joined with fund master) effective as of
 *  `date`, using the most recent rebalance on or before that date. */
export function getHoldingsForDateSync(
  dataset: PortfolioDataset,
  date: string,
): PortfolioHolding[] {
  const { weights, funds, navHistory, nifty500History, fundBenchmarks, benchmarkIndexHistory } = dataset;
  const { rebalanceDates, presentAt } = buildPresenceIndex(weights);
  const effectiveDate = findLatestOnOrBefore(rebalanceDates, date) ?? rebalanceDates[0];
  if (!effectiveDate) return [];

  const fundsByKey = new Map(funds.map((f) => [f.isin || f.schemeName, f]));
  const benchmarkByIsin = new Map(fundBenchmarks.map((b) => [b.isin, b.benchmarkIndexName]));
  const rows = weights.filter((w) => w.date === effectiveDate);

  return rows
    .map((w): PortfolioHolding => {
      const key = w.isin || w.schemeName;
      const info = fundsByKey.get(key);
      const unit = hashUnit(key);
      const holdingPeriod = computeHoldingPeriod(rebalanceDates, presentAt, key, effectiveDate);

      // These are annualized (CAGR) returns computed over the fund's own
      // holding tenure from real NAV/index history — unlike returnPct below,
      // which is still a per-fund placeholder pending historical
      // scheme-level NAV data.
      const navAtStart = getNAVForDateSync(navHistory, holdingPeriod.from);
      const navAtEnd = getNAVForDateSync(navHistory, holdingPeriod.to);
      const arPortfolioReturnPct =
        navAtStart && navAtEnd
          ? cagrReturn(navAtStart.portfolioNAV, navAtEnd.portfolioNAV, holdingPeriod.from, holdingPeriod.to)
          : 0;
      const nifty50ReturnPct =
        navAtStart && navAtEnd
          ? cagrReturn(navAtStart.benchmarkNAV, navAtEnd.benchmarkNAV, holdingPeriod.from, holdingPeriod.to)
          : 0;

      const nifty500Start = getIndexValueAtOrBefore(nifty500History, holdingPeriod.from);
      const nifty500End = getIndexValueAtOrBefore(nifty500History, holdingPeriod.to);
      const nifty500ReturnPct =
        nifty500Start && nifty500End
          ? cagrReturn(nifty500Start, nifty500End, holdingPeriod.from, holdingPeriod.to)
          : null;

      const ownBenchmarkName = benchmarkByIsin.get(w.isin) ?? null;
      const ownBenchmarkSeries = ownBenchmarkName ? benchmarkIndexHistory[ownBenchmarkName] : undefined;
      const ownBenchmarkStart = ownBenchmarkSeries && getIndexValueAtOrBefore(ownBenchmarkSeries, holdingPeriod.from);
      const ownBenchmarkEnd = ownBenchmarkSeries && getIndexValueAtOrBefore(ownBenchmarkSeries, holdingPeriod.to);
      // Only NSE-family indices have historical TRI data baked in (see
      // loadBenchmarkIndexHistory) — BSE-family benchmarks (BSE 100/500/250
      // Small Cap - TRI) resolve to undefined here and stay null.
      const ownBenchmarkReturnPct =
        ownBenchmarkStart && ownBenchmarkEnd
          ? cagrReturn(ownBenchmarkStart, ownBenchmarkEnd, holdingPeriod.from, holdingPeriod.to)
          : null;

      return {
        schemeName: w.schemeName,
        isin: w.isin,
        amc: info?.amc ?? deriveAMC(w.schemeName),
        category: info?.category ?? deriveCategory(w.schemeName),
        weight: w.weight,
        // Placeholder until overlaid with a live AMFI NAV via mergeLiveNAV,
        // or until per-fund historical NAV is connected as a data source.
        nav: Number((50 + unit * 250).toFixed(2)),
        returnPct: Number((-8 + unit * 30).toFixed(2)),
        navSource: "placeholder",
        holdingPeriod,
        arPortfolioReturnPct,
        nifty50ReturnPct,
        nifty500ReturnPct,
        ownBenchmarkName,
        ownBenchmarkReturnPct,
      };
    })
    .sort((a, b) => b.weight - a.weight);
}

/** Overlays live AMFI NAVs (matched by ISIN) onto a holdings list, falling
 *  back to the existing placeholder NAV for any fund AMFI doesn't cover. */
export function mergeLiveNAV(
  holdings: PortfolioHolding[],
  navByIsin: Map<string, AMFILiveNAV>,
): PortfolioHolding[] {
  if (navByIsin.size === 0) return holdings;
  return holdings.map((h) => {
    const live = navByIsin.get(h.isin);
    if (!live) return h;
    return { ...h, nav: live.nav, navSource: "amfi" };
  });
}

export async function getHoldingsForDate(
  date: string,
): Promise<PortfolioHolding[]> {
  const dataset = await getPortfolioDataset();
  return getHoldingsForDateSync(dataset, date);
}

/** Trailing-period return between two NAV points, in percent. */
function pctReturn(start: number, end: number): number {
  if (!start) return 0;
  return ((end - start) / start) * 100;
}

function shiftDate(iso: string, days: number): string {
  // Parse/format using local date components throughout (not toISOString,
  // which round-trips through UTC and can shift the day by one depending
  // on the runtime's timezone offset).
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function getSummaryMetricsSync(
  navHistory: NAVDataPoint[],
  date: string,
): SummaryMetrics {
  if (navHistory.length === 0) {
    throw new Error("NAV history is empty");
  }
  const dates = navHistory.map((p) => p.date);
  const asOfDate = findLatestOnOrBefore(dates, date) ?? dates[0];
  const current = navHistory.find((p) => p.date === asOfDate)!;
  const inception = navHistory[0];

  // "Portfolio Return" = trailing 1-year return relative to the as-of date.
  const oneYearAgoTarget = shiftDate(asOfDate, -365);
  const oneYearAgoDate = findLatestOnOrBefore(dates, oneYearAgoTarget) ?? inception.date;
  const oneYearAgo = navHistory.find((p) => p.date === oneYearAgoDate)!;

  const portfolioReturnPct = pctReturn(oneYearAgo.portfolioNAV, current.portfolioNAV);
  const benchmarkReturnPct = pctReturn(oneYearAgo.benchmarkNAV, current.benchmarkNAV);

  return {
    portfolioReturnPct,
    benchmarkReturnPct,
    alphaPct: portfolioReturnPct - benchmarkReturnPct,
    currentNAV: current.portfolioNAV,
    portfolioValue: (current.portfolioNAV / 100) * NOTIONAL_BASE_INVESTMENT,
    sinceInceptionReturnPct: pctReturn(inception.portfolioNAV, current.portfolioNAV),
    asOfDate,
  };
}

export async function getSummaryMetrics(date: string): Promise<SummaryMetrics> {
  const { navHistory } = await getPortfolioDataset();
  return getSummaryMetricsSync(navHistory, date);
}

export interface ReturnComparisonPoint {
  date: string;
  arReturnPct: number;
  nifty50ReturnPct: number;
  nifty500ReturnPct: number | null;
}

/** Cumulative return since inception for AR portfolio, Nifty 50 and Nifty
 *  500, all rebased to 0% at the portfolio's first NAV date so the three
 *  are directly comparable on one chart despite very different raw scales. */
export function computeReturnComparisonSeries(
  navHistory: NAVDataPoint[],
  nifty500History: IndexDataPoint[],
): ReturnComparisonPoint[] {
  if (navHistory.length === 0) return [];
  const inception = navHistory[0];
  const nifty500Inception = getIndexValueAtOrBefore(nifty500History, inception.date);

  return navHistory.map((p) => {
    const nifty500Value = getIndexValueAtOrBefore(nifty500History, p.date);
    return {
      date: p.date,
      arReturnPct: pctReturn(inception.portfolioNAV, p.portfolioNAV),
      nifty50ReturnPct: pctReturn(inception.benchmarkNAV, p.benchmarkNAV),
      nifty500ReturnPct:
        nifty500Inception && nifty500Value ? pctReturn(nifty500Inception, nifty500Value) : null,
    };
  });
}

export interface RollingMetricPoint {
  date: string;
  value: number;
}

const ROLLING_WINDOW_DAYS = 365;

/** Rolling ~1-year beta of the AR portfolio against Nifty 50, from daily
 *  returns, using an O(n) sliding window (running sums, not recomputed from
 *  scratch each step). Starts once a near-full window of history exists. */
export function computeRollingBetaSeries(navHistory: NAVDataPoint[]): RollingMetricPoint[] {
  const n = navHistory.length;
  if (n < 2) return [];

  const portfolioReturns = new Array<number>(n).fill(0);
  const benchmarkReturns = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    portfolioReturns[i] = navHistory[i].portfolioNAV / navHistory[i - 1].portfolioNAV - 1;
    benchmarkReturns[i] = navHistory[i].benchmarkNAV / navHistory[i - 1].benchmarkNAV - 1;
  }

  const result: RollingMetricPoint[] = [];
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let windowStart = 1;

  for (let i = 1; i < n; i++) {
    const x = benchmarkReturns[i];
    const y = portfolioReturns[i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;

    while (daysBetween(navHistory[windowStart].date, navHistory[i].date) > ROLLING_WINDOW_DAYS) {
      const ox = benchmarkReturns[windowStart];
      const oy = portfolioReturns[windowStart];
      sumX -= ox;
      sumY -= oy;
      sumXY -= ox * oy;
      sumX2 -= ox * ox;
      windowStart++;
    }

    const count = i - windowStart + 1;
    if (daysBetween(navHistory[windowStart].date, navHistory[i].date) >= ROLLING_WINDOW_DAYS * 0.9) {
      const meanX = sumX / count;
      const meanY = sumY / count;
      const covXY = sumXY / count - meanX * meanY;
      const varX = sumX2 / count - meanX * meanX;
      result.push({ date: navHistory[i].date, value: varX !== 0 ? Number((covXY / varX).toFixed(3)) : 0 });
    }
  }
  return result;
}

/** Rolling trailing-1-year excess return (AR portfolio return minus Nifty
 *  50 return), evaluated at every NAV date once a full trailing year exists. */
export function computeRollingExcessReturnSeries(navHistory: NAVDataPoint[]): RollingMetricPoint[] {
  if (navHistory.length === 0) return [];
  const dates = navHistory.map((p) => p.date);
  const pointsByDate = new Map(navHistory.map((p) => [p.date, p]));
  const inceptionDate = navHistory[0].date;

  const result: RollingMetricPoint[] = [];
  for (const point of navHistory) {
    const oneYearAgoTarget = shiftDate(point.date, -365);
    if (oneYearAgoTarget < inceptionDate) continue;
    const oneYearAgoDate = findLatestOnOrBefore(dates, oneYearAgoTarget);
    if (!oneYearAgoDate) continue;
    const oneYearAgo = pointsByDate.get(oneYearAgoDate)!;

    const portfolioReturnPct = pctReturn(oneYearAgo.portfolioNAV, point.portfolioNAV);
    const benchmarkReturnPct = pctReturn(oneYearAgo.benchmarkNAV, point.benchmarkNAV);
    result.push({ date: point.date, value: Number((portfolioReturnPct - benchmarkReturnPct).toFixed(2)) });
  }
  return result;
}

export interface FundStint {
  from: string;
  to: string;
  isActive: boolean;
}

/** Every contiguous stint (not just the one around a given date) during
 *  which a fund was held in the AR Model Portfolio — a fund dropped and
 *  later re-added shows up as two separate stints. */
export function getFundStints(dataset: PortfolioDataset, isin: string): FundStint[] {
  const { rebalanceDates, presentAt } = buildPresenceIndex(dataset.weights);
  const stints: FundStint[] = [];
  let i = 0;
  while (i < rebalanceDates.length) {
    if (!presentAt.get(rebalanceDates[i])!.has(isin)) {
      i++;
      continue;
    }
    const startIdx = i;
    while (i < rebalanceDates.length && presentAt.get(rebalanceDates[i])!.has(isin)) i++;
    const endIdx = i - 1;
    const isActive = endIdx === rebalanceDates.length - 1;
    stints.push({
      from: rebalanceDates[startIdx],
      to: isActive ? todayISO() : rebalanceDates[endIdx],
      isActive,
    });
  }
  return stints;
}

export interface FundFactsheetData {
  fund: FundInfo;
  currentWeight: number | null;
  stints: FundStint[];
  latestStint: FundStint | null;
  arPortfolioReturnPct: number | null;
  nifty50ReturnPct: number | null;
  nifty500ReturnPct: number | null;
  ownBenchmarkName: string | null;
  ownBenchmarkReturnPct: number | null;
}

/** All real, sourced data available for a single fund's factsheet: master
 *  info, every stint it's held the AR Model Portfolio, and CAGR vs AR
 *  Portfolio / Nifty 50 / Nifty 500 / its own disclosed benchmark over its
 *  most recent stint (same convention as the Holdings table). */
export function getFundFactsheetData(dataset: PortfolioDataset, isin: string): FundFactsheetData | null {
  const fund = dataset.funds.find((f) => f.isin === isin);
  if (!fund) return null;

  const stints = getFundStints(dataset, isin);
  const latestStint = stints[stints.length - 1] ?? null;

  const rebalanceDates = Array.from(new Set(dataset.weights.map((w) => w.date))).sort();
  const latestRebalance = rebalanceDates[rebalanceDates.length - 1];
  const currentRow = dataset.weights.find((w) => w.date === latestRebalance && w.isin === isin);
  const currentWeight = currentRow ? currentRow.weight : null;

  let arPortfolioReturnPct: number | null = null;
  let nifty50ReturnPct: number | null = null;
  let nifty500ReturnPct: number | null = null;

  if (latestStint) {
    const navAtStart = getNAVForDateSync(dataset.navHistory, latestStint.from);
    const navAtEnd = getNAVForDateSync(dataset.navHistory, latestStint.to);
    if (navAtStart && navAtEnd) {
      arPortfolioReturnPct = cagrReturn(navAtStart.portfolioNAV, navAtEnd.portfolioNAV, latestStint.from, latestStint.to);
      nifty50ReturnPct = cagrReturn(navAtStart.benchmarkNAV, navAtEnd.benchmarkNAV, latestStint.from, latestStint.to);
    }
    const n500Start = getIndexValueAtOrBefore(dataset.nifty500History, latestStint.from);
    const n500End = getIndexValueAtOrBefore(dataset.nifty500History, latestStint.to);
    if (n500Start && n500End) {
      nifty500ReturnPct = cagrReturn(n500Start, n500End, latestStint.from, latestStint.to);
    }
  }

  const benchmark = dataset.fundBenchmarks.find((b) => b.isin === isin);
  const ownBenchmarkName = benchmark?.benchmarkIndexName ?? null;
  let ownBenchmarkReturnPct: number | null = null;
  if (latestStint && ownBenchmarkName) {
    const series = dataset.benchmarkIndexHistory[ownBenchmarkName];
    if (series) {
      const s = getIndexValueAtOrBefore(series, latestStint.from);
      const e = getIndexValueAtOrBefore(series, latestStint.to);
      if (s && e) ownBenchmarkReturnPct = cagrReturn(s, e, latestStint.from, latestStint.to);
    }
  }

  return {
    fund,
    currentWeight,
    stints,
    latestStint,
    arPortfolioReturnPct,
    nifty50ReturnPct,
    nifty500ReturnPct,
    ownBenchmarkName,
    ownBenchmarkReturnPct,
  };
}
