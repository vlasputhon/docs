import { Wallet, ShoppingCart, Receipt } from "lucide-react";
import { getAnalyticsSummary, getRevenueSeries } from "@/lib/analytics/service";
import { listMachines } from "@/lib/machines/service";
import { formatRubles } from "@/lib/money";
import { PageHeader } from "@/components/dashboard/page-header";
import { PeriodSelector } from "@/components/dashboard/period-selector";
import { MachineFilter } from "@/components/dashboard/machine-filter";
import { MetricCard } from "@/components/dashboard/metric-card";
import { PaymentBreakdown } from "@/components/dashboard/payment-breakdown";
import { RevenueChart, SalesChart } from "@/components/dashboard/revenue-chart";
import type { PeriodKey } from "@/lib/time";

const VALID_PERIODS: PeriodKey[] = ["today", "yesterday", "week", "month", "year"];

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; machineId?: string }>;
}) {
  const { period: rawPeriod, machineId: rawMachineId } = await searchParams;
  const period = (
    VALID_PERIODS.includes(rawPeriod as PeriodKey) ? rawPeriod : "month"
  ) as PeriodKey;
  const machineId = rawMachineId && rawMachineId !== "all" ? rawMachineId : undefined;

  const [summary, series, machines] = await Promise.all([
    getAnalyticsSummary({ period, machineId }),
    getRevenueSeries({ period, machineId }),
    listMachines("all"),
  ]);

  return (
    <div>
      <PageHeader
        title="Аналитика"
        actions={
          <div className="flex flex-wrap gap-2">
            <MachineFilter
              value={rawMachineId ?? "all"}
              machines={machines.map((m) => ({ id: m.id, name: m.name }))}
            />
            <PeriodSelector value={period} />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          title="Выручка"
          value={formatRubles(summary.revenue)}
          changePct={summary.comparison?.revenueChangePct}
          icon={Wallet}
        />
        <MetricCard
          title="Продажи"
          value={String(summary.salesCount)}
          changePct={summary.comparison?.salesChangePct}
          icon={ShoppingCart}
        />
        <MetricCard title="Средний чек" value={formatRubles(summary.averageCheck)} icon={Receipt} />
      </div>

      <div className="mt-4">
        <PaymentBreakdown
          card={summary.cardRevenue}
          sbp={summary.sbpRevenue}
          cash={summary.cashRevenue}
          other={summary.otherRevenue}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RevenueChart title="Выручка" data={series} />
        <SalesChart title="Продажи" data={series} />
      </div>
    </div>
  );
}
