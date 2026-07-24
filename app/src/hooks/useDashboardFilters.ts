import { useEffect, useMemo, useState } from "react";
import type { PortfolioDataset } from "@/types/portfolio";

export interface DashboardFilters {
  selectedDate: string | null;
  rangeStart: string | null;
  rangeEnd: string | null;
  availableDates: string[];
  minDate: string | null;
  maxDate: string | null;
  setSelectedDate: (date: string) => void;
  setRangeStart: (date: string) => void;
  setRangeEnd: (date: string) => void;
}

/** Owns the global filter state (selected date + download date range) and
 *  initializes sensible defaults once the dataset has loaded. */
export function useDashboardFilters(dataset: PortfolioDataset | null): DashboardFilters {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);

  const availableDates = useMemo(
    () => dataset?.navHistory.map((p) => p.date) ?? [],
    [dataset],
  );
  const minDate = availableDates[0] ?? null;
  const maxDate = availableDates[availableDates.length - 1] ?? null;

  useEffect(() => {
    if (!dataset || selectedDate) return;
    setSelectedDate(maxDate);
    setRangeStart(minDate);
    setRangeEnd(maxDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset]);

  return {
    selectedDate,
    rangeStart,
    rangeEnd,
    availableDates,
    minDate,
    maxDate,
    setSelectedDate,
    setRangeStart,
    setRangeEnd,
  };
}
