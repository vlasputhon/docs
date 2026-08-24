import { Badge } from "@/components/ui/badge";

export type HealthStatus = "OK" | "WARNING" | "ERROR" | "UNKNOWN";

const CONFIG: Record<
  HealthStatus,
  { label: string; dot: string; variant: "success" | "warning" | "destructive" | "unknown" }
> = {
  OK: { label: "Работает", dot: "🟢", variant: "success" },
  WARNING: { label: "Предупреждение", dot: "🟡", variant: "warning" },
  ERROR: { label: "Ошибка", dot: "🔴", variant: "destructive" },
  UNKNOWN: { label: "Нет данных", dot: "⚪", variant: "unknown" },
};

export function StatusBadge({ status }: { status: HealthStatus }) {
  const c = CONFIG[status];
  return (
    <Badge variant={c.variant}>
      <span aria-hidden="true">{c.dot}</span>
      {c.label}
    </Badge>
  );
}

export function statusDot(status: HealthStatus): string {
  return CONFIG[status].dot;
}

export function statusText(status: HealthStatus): string {
  return CONFIG[status].label;
}
