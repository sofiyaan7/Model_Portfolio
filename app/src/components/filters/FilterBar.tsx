import { DatePicker } from "@/components/filters/DatePicker";
import type { DashboardFilters } from "@/hooks/useDashboardFilters";

interface FilterBarProps {
  filters: DashboardFilters;
}

export function FilterBar({ filters }: FilterBarProps) {
  const { selectedDate, availableDates, minDate, maxDate, setSelectedDate } = filters;

  return (
    <div className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-end gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <DatePicker
          label="As of Date"
          value={selectedDate}
          onChange={setSelectedDate}
          availableDates={availableDates}
          minDate={minDate}
          maxDate={maxDate}
        />
      </div>
    </div>
  );
}
