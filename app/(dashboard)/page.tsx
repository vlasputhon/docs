import { Wallet, ShoppingCart, Receipt } from "lucide-react";
import { getAnalyticsSummary, getLastNDaysRevenue } from "@/lib/analytics/service";
import { listMachines } from "@/lib/machines/service";
import { prisma } from "@/lib/db/prisma";
import { formatRubles } from "@/lib/money";
import { PageHeader } from "@/components/dashboard/page-header";
import { PeriodSelector } from "@/components/dashboard/period-selector";
import { MetricCard } from "@/components/dashboard/metric-card";
import { PaymentBreakdown } from "@/components/dashboard/payment-breakdown";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { MachineStatusList } from "@/components/machines/machine-status-list";
import { LiquidStatusList } from "@/components/liquids/liquid-status-list";
import type { PeriodKey } from "@/lib/time";

const VALID_PERIODS: PeriodKey[] = ["today", "yesterday", "week", "month", "year"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const { period: rawPeriod } = await searchParams;
  const period = (
    VALID_PERIODS.includes(rawPeriod as PeriodKey) ? rawPeriod : "today"
  ) as PeriodKey;

  const [summary, series, machines, containers] = await Promise.all([
    getAnalyticsSummary({ period }),
    getLastNDaysRevenue(7),
    listMachines("all"),
    prisma.container.findMany({
      where: { active: true, machine: { lifecycle: "ACTIVE" } },
      include: { liquid: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div>
      <PageHeader title="Главная" actions={<PeriodSelector value={period} />} />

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
        <MachineStatusList
          machines={machines.map((m) => ({ id: m.id, name: m.name, status: m.status }))}
        />
        <LiquidStatusList
          containers={containers.map((c) => ({
            id: c.id,
            name: c.liquid?.name ?? c.name,
            status: c.status,
          }))}
        />
      </div>

      <div className="mt-4">
        <RevenueChart title="Выручка за последние 7 дней" data={series} />
      </div>
    </div>
  );
}
