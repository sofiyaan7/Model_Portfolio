import { FileSpreadsheet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/filters/DatePicker";
import type { DashboardFilters } from "@/hooks/useDashboardFilters";

interface DownloadCardProps {
  filters: DashboardFilters;
  onExport: (startDate: string, endDate: string) => void;
}

export function DownloadCard({ filters, onExport }: DownloadCardProps) {
  const { rangeStart, rangeEnd, minDate, maxDate, setRangeStart, setRangeEnd } = filters;

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-primary">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
          <CardTitle className="text-base font-semibold">Export Portfolio Data</CardTitle>
        </div>
        <CardDescription>
          Select a date range and export NAV, allocation and holdings data to Excel.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-end gap-4">
          <DatePicker
            label="Start Date"
            value={rangeStart}
            onChange={setRangeStart}
            minDate={minDate}
            maxDate={rangeEnd ?? maxDate}
          />
          <DatePicker
            label="End Date"
            value={rangeEnd}
            onChange={setRangeEnd}
            minDate={rangeStart ?? minDate}
            maxDate={maxDate}
          />
          <Button
            className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90"
            onClick={() => {
              if (rangeStart && rangeEnd) onExport(rangeStart, rangeEnd);
            }}
            disabled={!rangeStart || !rangeEnd}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export to Excel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
