import { useMemo, useRef, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Search, FileDown, Radio, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getFundFactsheetData } from "@/services/portfolioService";
import { formatDateLong, formatNumber, formatPercent } from "@/lib/format";
import { usePortfolio } from "@/context/PortfolioContext";

function ReturnStat({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      {value === null ? (
        <span className="text-sm text-muted-foreground/50">—</span>
      ) : (
        <span className={`text-sm font-semibold tabular-nums ${value >= 0 ? "text-positive" : "text-destructive"}`}>
          {formatPercent(value)}
        </span>
      )}
    </div>
  );
}

export function FactsheetSection() {
  const { dataset, liveNavByIsin } = usePortfolio();
  const [query, setQuery] = useState("");
  const [selectedIsin, setSelectedIsin] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    if (!dataset || !query.trim() || selectedIsin) return [];
    const q = query.trim().toLowerCase();
    return dataset.funds
      .filter((f) => f.schemeName.toLowerCase().includes(q) || f.amc.toLowerCase().includes(q))
      .slice(0, 8);
  }, [dataset, query, selectedIsin]);

  const factsheet = useMemo(() => {
    if (!dataset || !selectedIsin) return null;
    return getFundFactsheetData(dataset, selectedIsin);
  }, [dataset, selectedIsin]);

  const liveNav = selectedIsin ? liveNavByIsin.get(selectedIsin) : undefined;

  async function handleDownloadPDF() {
    if (!sheetRef.current || !factsheet) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const imgWidth = pageWidth - 48;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 24, 24, imgWidth, imgHeight);
      const safeName = factsheet.fund.schemeName.replace(/[^\w\- ]/g, "").trim();
      pdf.save(`${safeName || "Fund"}-Factsheet.pdf`);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Factsheet of Individual Funds</CardTitle>
        <CardDescription>
          Search any fund that has ever been part of the AR Model Portfolio. Live NAV is sourced from
          AMFI; benchmark CAGR from NSE Indices; holding history from the model portfolio's own records.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-2">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIsin(null);
            }}
            placeholder="Search funds by name or AMC..."
            className="pl-8"
          />
          {matches.length > 0 && (
            <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-border bg-popover shadow-lg">
              {matches.map((f) => (
                <button
                  key={f.isin}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-secondary"
                  onClick={() => {
                    setSelectedIsin(f.isin);
                    setQuery(f.schemeName);
                  }}
                >
                  <span className="font-medium text-foreground">{f.schemeName}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{f.amc}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {!factsheet && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Search for a fund above to view its factsheet.
          </p>
        )}

        {factsheet && (
          <>
            <div ref={sheetRef} className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-col gap-1 border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-foreground">{factsheet.fund.schemeName}</h3>
                  <Badge variant="secondary" className="font-normal">{factsheet.fund.category}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{factsheet.fund.amc} · ISIN {factsheet.fund.isin}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-4">
                <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Latest NAV
                  </span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold tabular-nums text-foreground">
                    {liveNav ? (
                      <>
                        <Radio className="h-3 w-3 text-positive" strokeWidth={2.5} />
                        {formatNumber(liveNav.nav)}
                      </>
                    ) : (
                      <span className="text-muted-foreground/50">—</span>
                    )}
                  </span>
                  {liveNav && <span className="text-[10px] text-muted-foreground">as of {formatDateLong(liveNav.date)}</span>}
                </div>
                <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Current Weight
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-foreground">
                    {factsheet.currentWeight !== null ? `${formatNumber(factsheet.currentWeight)}%` : "Not held"}
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded-lg border border-border p-3 sm:col-span-2">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Primary Benchmark
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {factsheet.ownBenchmarkName ?? "—"}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  CAGR {factsheet.latestStint && `· ${formatDateLong(factsheet.latestStint.from)} – ${factsheet.latestStint.isActive ? "present" : formatDateLong(factsheet.latestStint.to)}`}
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <ReturnStat label="AR Portfolio" value={factsheet.arPortfolioReturnPct} />
                  <ReturnStat label="Nifty 50" value={factsheet.nifty50ReturnPct} />
                  <ReturnStat label="Nifty 500" value={factsheet.nifty500ReturnPct} />
                  <ReturnStat label="Own Benchmark" value={factsheet.ownBenchmarkReturnPct} />
                </div>
              </div>

              <div className="pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Held in AR Model Portfolio
                </p>
                <div className="flex flex-col gap-1.5">
                  {factsheet.stints.map((s) => (
                    <div
                      key={s.from}
                      className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                    >
                      <span className="text-foreground">
                        {formatDateLong(s.from)} – {s.isActive ? "Present" : formatDateLong(s.to)}
                      </span>
                      <Badge variant={s.isActive ? "default" : "secondary"} className="font-normal">
                        {s.isActive ? "Active" : "Dropped"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Generated from AMFI NAV data, NSE Indices benchmark history, and AR Model Portfolio
                records — not an official AMC factsheet. Generated {formatDateLong(new Date().toISOString().slice(0, 10))}.
              </div>
            </div>

            <Button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="w-fit gap-2 bg-accent text-accent-foreground hover:bg-accent/90"
            >
              <FileDown className="h-4 w-4" />
              {downloading ? "Generating PDF…" : "Download PDF"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
