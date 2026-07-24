import { cn } from "@/lib/utils";

export const DASHBOARD_TABS = [
  "Overview",
  "Portfolio",
  "Performance",
  "Analysis",
  "Download",
] as const;

export type DashboardTab = (typeof DASHBOARD_TABS)[number];

interface TabNavProps {
  active: DashboardTab;
  onChange: (tab: DashboardTab) => void;
}

export function TabNav({ active, onChange }: TabNavProps) {
  return (
    <nav className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-[1920px] gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
        {DASHBOARD_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            className={cn(
              "relative whitespace-nowrap px-4 py-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              active === tab && "text-primary",
            )}
          >
            {tab}
            {active === tab && (
              <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent" />
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}
