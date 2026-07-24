import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { TabNav, DASHBOARD_TABS, type DashboardTab } from "@/components/layout/TabNav";
import { FilterBar } from "@/components/filters/FilterBar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PortfolioProvider, usePortfolio } from "@/context/PortfolioContext";
import { Overview } from "@/pages/Overview";
import { Portfolio } from "@/pages/Portfolio";
import { Performance } from "@/pages/Performance";
import { Analysis } from "@/pages/Analysis";
import { DownloadPage } from "@/pages/DownloadPage";

const TAB_ROUTES: Record<DashboardTab, string> = {
  Overview: "/",
  Portfolio: "/portfolio",
  Performance: "/performance",
  Analysis: "/analysis",
  Download: "/download",
};

function activeTabFromPath(pathname: string): DashboardTab {
  const entry = Object.entries(TAB_ROUTES).find(([, path]) => path === pathname);
  return (entry?.[0] as DashboardTab) ?? "Overview";
}

function AppShell() {
  const { filters, error } = usePortfolio();
  const location = useLocation();
  const navigate = useNavigate();
  const active = activeTabFromPath(location.pathname);

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <Navbar />
      <TabNav active={active} onChange={(tab) => navigate(TAB_ROUTES[tab])} />
      <FilterBar filters={filters} />

      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {error ? (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Failed to load portfolio data: {error}
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/performance" element={<Performance />} />
            <Route path="/analysis" element={<Analysis />} />
            <Route path="/download" element={<DownloadPage />} />
          </Routes>
        )}
      </main>

      <footer className="border-t border-border bg-card px-4 py-4 text-center text-xs text-muted-foreground sm:px-6 lg:px-8">
        AR Model Portfolio Dashboard — data sourced from internal Excel workbooks · {DASHBOARD_TABS.length} sections
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <TooltipProvider>
        <PortfolioProvider>
          <AppShell />
        </PortfolioProvider>
      </TooltipProvider>
    </BrowserRouter>
  );
}

export default App;
