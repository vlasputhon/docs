import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function MetricCard({
  title,
  value,
  changePct,
  icon: Icon,
  className,
}: {
  title: string;
  value: string;
  changePct?: number | null;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-0">
        <CardTitle>{title}</CardTitle>
        {Icon && <Icon className="text-muted-foreground size-4" aria-hidden="true" />}
      </CardHeader>
      <CardContent className="pt-1">
        <p className="text-foreground text-2xl font-semibold tracking-tight">{value}</p>
        {changePct != null && (
          <p
            className={cn(
              "mt-1 text-xs font-medium",
              changePct > 0
                ? "text-success"
                : changePct < 0
                  ? "text-destructive"
                  : "text-muted-foreground",
            )}
          >
            {changePct > 0 ? "+" : ""}
            {changePct}% к прошлому периоду
          </p>
        )}
      </CardContent>
    </Card>
  );
}
