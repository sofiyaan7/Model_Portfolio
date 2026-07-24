import type { LucideIcon } from "lucide-react";
import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PlaceholderCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  className?: string;
  minHeight?: number;
}

export function PlaceholderCard({
  title,
  description,
  icon: Icon = Sparkles,
  className,
  minHeight = 220,
}: PlaceholderCardProps) {
  return (
    <Card className={cn("border-border/80 border-dashed shadow-sm", className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <Badge variant="outline" className="border-accent/40 text-accent">
          Coming Soon
        </Badge>
      </CardHeader>
      <CardContent>
        <div
          className="flex flex-col items-center justify-center gap-3 rounded-lg bg-secondary/60 text-center"
          style={{ minHeight }}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-card text-muted-foreground shadow-sm">
            <Icon className="h-5 w-5" />
          </div>
          <div className="max-w-xs">
            <p className="text-sm font-medium text-foreground">{title}</p>
            {description && (
              <p className="mt-1 text-xs text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
