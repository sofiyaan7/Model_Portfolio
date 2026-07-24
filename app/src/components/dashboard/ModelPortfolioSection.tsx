import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HoldingsTable } from "@/components/dashboard/HoldingsTable";
import { getHoldingsForDateSync, mergeLiveNAV } from "@/services/portfolioService";
import { formatDateLong } from "@/lib/format";
import type { AMFILiveNAV, PortfolioDataset } from "@/types/portfolio";

interface ModelPortfolioSectionProps {
  dataset: PortfolioDataset | null;
  liveNavByIsin: Map<string, AMFILiveNAV>;
  fundLookupNamesByIsin: Map<string, string>;
}

/** Lets the user pick any rebalance date and view the AR Model Portfolio
 *  (fund weights) as it stood on that date, sourced directly from the
 *  portfolio weights Excel sheet, with live per-fund NAVs overlaid from AMFI. */
export function ModelPortfolioSection({ dataset, liveNavByIsin, fundLookupNamesByIsin }: ModelPortfolioSectionProps) {
  const [date, setDate] = useState<string | null>(null);

  // Newest first, so the dropdown opens right where users usually want to
  // look instead of requiring them to scroll back through years of history.
  const rebalanceDatesDesc = useMemo(
    () => Array.from(new Set(dataset?.weights.map((w) => w.date) ?? [])).sort().reverse(),
    [dataset],
  );
  const latestDate = rebalanceDatesDesc[0] ?? null;

  useEffect(() => {
    if (!date && latestDate) setDate(latestDate);
  }, [date, latestDate]);

  const holdings = useMemo(() => {
    if (!dataset || !date) return [];
    return mergeLiveNAV(getHoldingsForDateSync(dataset, date), liveNavByIsin);
  }, [dataset, date, liveNavByIsin]);

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">AR Model Portfolio</CardTitle>
          <CardDescription>
            Select a rebalance date to view the model portfolio composition as of that date.
          </CardDescription>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Portfolio as of
          </label>
          <Select value={date ?? ""} onValueChange={setDate}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select date" />
            </SelectTrigger>
            <SelectContent>
              {rebalanceDatesDesc.map((d) => (
                <SelectItem key={d} value={d}>
                  {formatDateLong(d)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <HoldingsTable holdings={holdings} loading={!dataset} fundLookupNamesByIsin={fundLookupNamesByIsin} />
      </CardContent>
    </Card>
  );
}
