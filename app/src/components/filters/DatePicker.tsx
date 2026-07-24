import { useMemo, useState } from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatDateLong, toLocalISODate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  label: string;
  value: string | null;
  onChange: (isoDate: string) => void;
  availableDates?: string[];
  minDate?: string | null;
  maxDate?: string | null;
  className?: string;
}

export function DatePicker({
  label,
  value,
  onChange,
  availableDates,
  minDate,
  maxDate,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const availableSet = useMemo(
    () => (availableDates ? new Set(availableDates) : null),
    [availableDates],
  );

  const selected = value ? new Date(value) : undefined;
  const min = minDate ? new Date(minDate) : undefined;
  const max = maxDate ? new Date(maxDate) : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-[168px] justify-start gap-2 border-input bg-background font-normal text-foreground"
          >
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
            {value ? formatDateLong(value) : "Select date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            startMonth={min}
            endMonth={max}
            disabled={(date) => {
              if (min && date < min) return true;
              if (max && date > max) return true;
              if (availableSet) {
                return !availableSet.has(toLocalISODate(date));
              }
              return false;
            }}
            onSelect={(date) => {
              if (!date) return;
              onChange(toLocalISODate(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
