import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { DownloadCard } from "@/components/dashboard/DownloadCard";
import { usePortfolio } from "@/context/PortfolioContext";
import { exportPortfolioData } from "@/services/exportService";
import { formatDateLong } from "@/lib/format";

export function DownloadPage() {
  const { dataset, filters } = usePortfolio();
  const [lastExport, setLastExport] = useState<{ start: string; end: string } | null>(null);

  function handleExport(startDate: string, endDate: string) {
    if (!dataset) return;
    exportPortfolioData(dataset.navHistory, startDate, endDate);
    setLastExport({ start: startDate, end: endDate });
  }

  return (
    <div className="flex flex-col gap-6">
      <DownloadCard filters={filters} onExport={handleExport} />

      {lastExport && (
        <div className="flex items-center gap-2 rounded-lg border border-positive/30 bg-positive/10 px-4 py-3 text-sm text-positive">
          <CheckCircle2 className="h-4 w-4" />
          Downloaded AR NAV and Nifty 50 NAV for {formatDateLong(lastExport.start)} – {formatDateLong(lastExport.end)}.
        </div>
      )}
    </div>
  );
}
