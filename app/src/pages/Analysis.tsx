import { Building2, Scale } from "lucide-react";
import { PlaceholderCard } from "@/components/common/PlaceholderCard";
import { FactsheetSection } from "@/components/dashboard/FactsheetSection";

export function Analysis() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PlaceholderCard
          title="MF Market Cap"
          description="Market cap distribution across underlying mutual fund holdings."
          icon={Building2}
        />
        <PlaceholderCard
          title="Earnings vs Valuation for Current Portfolio"
          description="Earnings growth mapped against valuation multiples for the current portfolio."
          icon={Scale}
        />
      </div>
      <FactsheetSection />
    </div>
  );
}
