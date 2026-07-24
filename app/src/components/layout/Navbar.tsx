import { LineChart } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-primary text-primary-foreground">
      <div className="mx-auto flex h-16 max-w-[1920px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <LineChart className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <div className="leading-tight">
            <p className="text-[15px] font-semibold tracking-tight">
              AR Model Portfolio
            </p>
            <p className="text-[11px] text-primary-foreground/60">
              Asset Allocation Dashboard
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-6 text-xs text-primary-foreground/70 sm:flex">
          <span>Anand Rathi Wealth</span>
          <span className="h-4 w-px bg-primary-foreground/20" />
          <span>Data since May 2013</span>
        </div>
      </div>
    </header>
  );
}
