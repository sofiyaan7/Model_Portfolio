import { useMemo, useState } from "react";
import { ArrowUpDown, Radio, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateLong, formatNumber, formatPercent } from "@/lib/format";
import { buildFundLookupUrl } from "@/services/fundLookupService";
import { cn } from "@/lib/utils";
import type { HoldingPeriod, PortfolioHolding } from "@/types/portfolio";

type SortKey =
  | "schemeName"
  | "category"
  | "weight"
  | "nav"
  | "returnPct"
  | "arPortfolioReturnPct"
  | "nifty50ReturnPct"
  | "nifty500ReturnPct"
  | "ownBenchmarkReturnPct";
type SortDir = "asc" | "desc";

const COLUMNS: Array<{ key: SortKey; label: string; align?: "right" }> = [
  { key: "schemeName", label: "Fund Name" },
  { key: "category", label: "Category" },
  { key: "weight", label: "Weight", align: "right" },
  { key: "nav", label: "NAV", align: "right" },
  { key: "returnPct", label: "Return", align: "right" },
  { key: "arPortfolioReturnPct", label: "AR Portfolio (CAGR)", align: "right" },
  { key: "nifty50ReturnPct", label: "Nifty 50 (CAGR)", align: "right" },
  { key: "nifty500ReturnPct", label: "Nifty 500 (CAGR)", align: "right" },
  { key: "ownBenchmarkReturnPct", label: "Own Benchmark (CAGR)", align: "right" },
];

interface HoldingsTableProps {
  holdings: PortfolioHolding[];
  loading?: boolean;
  fundLookupNamesByIsin?: Map<string, string>;
}

function periodLabel(period: HoldingPeriod): string {
  return period.isActive
    ? `Held since ${formatDateLong(period.from)} · return to date`
    : `Held ${formatDateLong(period.from)} – ${formatDateLong(period.to)} · dropped from portfolio`;
}

function ReturnCell({
  value,
  tooltip,
  caption,
  emptyTooltip,
}: {
  value: number | null;
  tooltip: string;
  caption?: string;
  emptyTooltip?: string;
}) {
  if (value === null) {
    return (
      <TableCell className="text-right">
        {caption && <div className="text-[10px] text-muted-foreground/70">{caption}</div>}
        {emptyTooltip ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-default text-muted-foreground/50 underline decoration-dotted underline-offset-4">
                —
              </span>
            </TooltipTrigger>
            <TooltipContent>{emptyTooltip}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-muted-foreground/50">—</span>
        )}
      </TableCell>
    );
  }
  return (
    <TableCell className="text-right">
      {caption && <div className="text-[10px] text-muted-foreground/70">{caption}</div>}
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              "cursor-default tabular-nums font-medium underline decoration-dotted underline-offset-4",
              value >= 0 ? "text-positive" : "text-destructive",
              "decoration-muted-foreground/50",
            )}
          >
            {formatPercent(value)}
          </span>
        </TooltipTrigger>
        <TooltipContent>{tooltip}</TooltipContent>
      </Tooltip>
    </TableCell>
  );
}

export function HoldingsTable({ holdings, loading, fundLookupNamesByIsin }: HoldingsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("weight");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sorted = useMemo(() => {
    return [...holdings].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      const cmp =
        typeof av === "string"
          ? av.localeCompare(bv as string)
          : (av as number) - (bv as number);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [holdings, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">
          Portfolio Holdings
        </CardTitle>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Radio className="h-3 w-3 text-positive" strokeWidth={2.5} />
          Live NAV from AMFI · all returns are hoverable for the exact holding period they cover
        </p>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="overflow-auto rounded-lg border border-border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                {COLUMNS.map((col) => (
                  <TableHead
                    key={col.key}
                    className={cn(
                      "cursor-pointer select-none text-[11px] font-medium uppercase tracking-wide text-muted-foreground",
                      col.align === "right" && "text-right",
                    )}
                    onClick={() => toggleSort(col.key)}
                  >
                    <span
                      className={cn(
                        "inline-flex items-center gap-1",
                        col.align === "right" && "flex-row-reverse",
                      )}
                    >
                      {col.label}
                      <ArrowUpDown
                        className={cn(
                          "h-3 w-3",
                          sortKey === col.key ? "text-primary" : "text-muted-foreground/40",
                        )}
                      />
                    </span>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length} className="py-10 text-center text-muted-foreground">
                    Loading holdings…
                  </TableCell>
                </TableRow>
              ) : sorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length} className="py-10 text-center text-muted-foreground">
                    No holdings for this date.
                  </TableCell>
                </TableRow>
              ) : (
                sorted.map((h) => {
                  const tooltip = periodLabel(h.holdingPeriod);
                  return (
                    <TableRow key={h.isin || h.schemeName}>
                      <TableCell className="font-medium text-foreground">
                        <a
                          href={buildFundLookupUrl(h.isin, h.schemeName, fundLookupNamesByIsin ?? new Map())}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-center gap-1.5 hover:text-primary hover:underline"
                        >
                          {h.schemeName}
                          <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground/50 group-hover:text-primary" />
                        </a>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-normal">
                          {h.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(h.weight)}%</TableCell>
                      <TableCell className="text-right tabular-nums">
                        <span className="inline-flex items-center justify-end gap-1.5">
                          {h.navSource === "amfi" && (
                            <Radio className="h-3 w-3 text-positive" strokeWidth={2.5} />
                          )}
                          {formatNumber(h.nav)}
                        </span>
                      </TableCell>
                      <ReturnCell value={h.returnPct} tooltip={tooltip} />
                      <ReturnCell value={h.arPortfolioReturnPct} tooltip={`AR Model Portfolio CAGR · ${tooltip}`} />
                      <ReturnCell value={h.nifty50ReturnPct} tooltip={`Nifty 50 CAGR · ${tooltip}`} />
                      <ReturnCell value={h.nifty500ReturnPct} tooltip={`Nifty 500 CAGR · ${tooltip}`} />
                      <ReturnCell
                        value={h.ownBenchmarkReturnPct}
                        caption={h.ownBenchmarkName ?? undefined}
                        tooltip={`${h.ownBenchmarkName} CAGR · ${tooltip}`}
                        emptyTooltip={
                          h.ownBenchmarkName
                            ? "Return not available — no historical data for this index yet (BSE-family indices aren't sourced yet)"
                            : "No disclosed benchmark found for this fund"
                        }
                      />
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {!loading && sorted.length > 0 && (
          <p className="pt-3 text-xs text-muted-foreground">
            Showing all {sorted.length} funds
          </p>
        )}
      </CardContent>
    </Card>
  );
}
