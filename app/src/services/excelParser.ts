import * as XLSX from "xlsx";
import type { FundBenchmark, FundWeight, IndexDataPoint, NAVDataPoint } from "@/types/portfolio";

/** Loads a workbook from a URL (public/data/*.xlsx by default). */
export async function loadWorkbook(url: string): Promise<XLSX.WorkBook> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load workbook at ${url}: ${res.status}`);
  }
  const buffer = await res.arrayBuffer();
  // Deliberately not using cellDates: true — converting Excel serials to JS
  // Date objects goes through a UTC->local conversion that can shift the
  // date by one day depending on the browser's timezone. Keeping raw
  // serials and parsing them with SSF.parse_date_code (below) is timezone-safe.
  return XLSX.read(buffer, { type: "array" });
}

/** Converts an Excel serial date, JS Date, or date string into ISO yyyy-MM-dd. */
export function toISODate(value: unknown): string {
  if (value instanceof Date) {
    return formatISO(value);
  }
  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    return formatISO(new Date(parsed.y, parsed.m - 1, parsed.d));
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    // Handles both "5/31/13" and "30-Nov-25" style strings.
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return formatISO(parsed);
    }
  }
  throw new Error(`Unable to parse date value: ${String(value)}`);
}

function formatISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Parses the "Investment Growth" sheet of the NAV workbook.
 * Expected columns: Date | AR Equity Reco- With Shift | Nifty 50
 */
export function parseNAVHistory(
  workbook: XLSX.WorkBook,
  sheetName = "Investment Growth",
): NAVDataPoint[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" not found in NAV workbook`);
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  const points: NAVDataPoint[] = [];
  for (const row of rows) {
    const dateRaw = row["Date"];
    const portfolioRaw = row["AR Equity Reco- With Shift"];
    const benchmarkRaw = row["Nifty 50"];
    if (dateRaw === "" || portfolioRaw === "" || benchmarkRaw === "") continue;

    points.push({
      date: toISODate(dateRaw),
      portfolioNAV: Number(portfolioRaw),
      benchmarkNAV: Number(benchmarkRaw),
    });
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Parses a portfolio weights sheet with columns:
 * Scheme Name | ISIN | Date | Weights
 */
export function parsePortfolioWeights(
  workbook: XLSX.WorkBook,
  sheetName = "With Shift ",
): FundWeight[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" not found in portfolio workbook`);
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  const weights: FundWeight[] = [];
  for (const row of rows) {
    const schemeName = String(row["Scheme Name"] ?? "").trim();
    const isin = String(row["ISIN "] ?? row["ISIN"] ?? "").trim();
    const dateRaw = row["Date"];
    const weightRaw = row["Weights"];
    if (!schemeName || dateRaw === "" || weightRaw === "") continue;
    // The sheet embeds a repeated header row before each rebalance block;
    // skip those rather than treating them as data.
    if (schemeName === "Scheme Name" || dateRaw === "Date") continue;

    weights.push({
      schemeName,
      isin,
      date: toISODate(dateRaw),
      weight: Number(weightRaw),
    });
  }
  return weights.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Parses the fund benchmark workbook (a raw query export with a title/blank
 * rows before the real header). Keeps only the "Primary" benchmark per fund
 * — funds also list an "Additional" benchmark, which we don't need.
 * Columns: Scheme Code | Scheme Name | SD_Scheme ISIN | SD_Benchmark Index | SD_Benchmark Type
 */
export function parseFundBenchmarks(
  workbook: XLSX.WorkBook,
  sheetName = "Sheet1",
): FundBenchmark[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" not found in benchmark workbook`);
  }
  // Row 4 (0-indexed 3) is the real header; rows above are a report title/blank.
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    range: 3,
    defval: "",
  });

  const benchmarks: FundBenchmark[] = [];
  for (const row of rows) {
    const isin = String(row["SD_Scheme ISIN"] ?? "").trim();
    const schemeName = String(row["Scheme Name"] ?? "").trim();
    const benchmarkIndexName = String(row["SD_Benchmark Index"] ?? "").trim();
    const type = String(row["SD_Benchmark Type"] ?? "").trim();
    if (!isin || !benchmarkIndexName || type !== "Primary") continue;

    benchmarks.push({ isin, schemeName, benchmarkIndexName });
  }
  return benchmarks;
}

/**
 * Parses the fund category workbook (same raw query-export shape as the
 * benchmark workbook — title/blank rows before the real header).
 * Columns: Scheme Code | Scheme Name | SD_Scheme ISIN | SD_Scheme ISIN Remark | SD_Category
 */
export function parseFundCategories(
  workbook: XLSX.WorkBook,
  sheetName = "Sheet1",
): Map<string, string> {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" not found in category workbook`);
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    range: 3,
    defval: "",
  });

  const categoriesByIsin = new Map<string, string>();
  for (const row of rows) {
    const isin = String(row["SD_Scheme ISIN"] ?? "").trim();
    const category = String(row["SD_Category"] ?? "").trim();
    if (!isin || !category) continue;
    categoriesByIsin.set(isin, category);
  }
  return categoriesByIsin;
}

/** Parses the baked Nifty 500 daily-close JSON — no live CORS-friendly API
 * exists for NSE index history, so this is refreshed manually/periodically
 * from Yahoo Finance's chart API. */
export async function loadNifty500History(url: string): Promise<IndexDataPoint[]> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load Nifty 500 history at ${url}: ${res.status}`);
  }
  const rows: Array<{ date: string; close: number }> = await res.json();
  return rows
    .map((r) => ({ date: r.date, value: r.close }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Loads the baked benchmark index (TRI) history — a map of exact benchmark
 * index name (matching SD_Benchmark Index in the benchmark workbook) to its
 * daily Total Returns Index series. Sourced from niftyindices.com's
 * getTotalReturnIndexString endpoint, refreshed manually/periodically.
 * BSE-family indices (BSE 100/500/250 Small Cap - TRI) aren't included —
 * bseindia.com isn't reachable from this environment.
 */
export async function loadBenchmarkIndexHistory(
  url: string,
): Promise<Record<string, IndexDataPoint[]>> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load benchmark index history at ${url}: ${res.status}`);
  }
  const raw: Record<string, Array<{ date: string; value: number }>> = await res.json();
  const result: Record<string, IndexDataPoint[]> = {};
  for (const [name, points] of Object.entries(raw)) {
    result[name] = [...points].sort((a, b) => a.date.localeCompare(b.date));
  }
  return result;
}
