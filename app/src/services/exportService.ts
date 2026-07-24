import * as XLSX from "xlsx";
import type { NAVDataPoint } from "@/types/portfolio";

/**
 * Builds and downloads an Excel workbook with AR portfolio NAV and Nifty 50
 * benchmark NAV for every date in [startDate, endDate] (inclusive).
 */
export function exportPortfolioData(
  navHistory: NAVDataPoint[],
  startDate: string,
  endDate: string,
): void {
  const rows = navHistory
    .filter((p) => p.date >= startDate && p.date <= endDate)
    .map((p) => ({
      Date: p.date,
      "AR NAV": p.portfolioNAV,
      "Nifty 50 NAV": p.benchmarkNAV,
    }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!cols"] = [{ wch: 12 }, { wch: 14 }, { wch: 14 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "NAV History");

  XLSX.writeFile(workbook, `AR-Model-Portfolio-NAV_${startDate}_to_${endDate}.xlsx`);
}
