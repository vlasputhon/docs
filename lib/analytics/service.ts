import { prisma } from "@/lib/db/prisma";
import { getPeriodRange, getPreviousPeriodRange, type PeriodKey } from "@/lib/time";
import type { Prisma } from "@prisma/client";

export interface AnalyticsFilter {
  period: PeriodKey;
  machineId?: string;
  /** Только для period="custom" */
  customRange?: { start: Date; end: Date };
}

export interface AnalyticsSummary {
  revenue: number; // копейки
  salesCount: number;
  averageCheck: number; // копейки
  cashRevenue: number;
  cardRevenue: number;
  sbpRevenue: number;
  otherRevenue: number;
  comparison: {
    revenueChangePct: number | null;
    salesChangePct: number | null;
  } | null;
}

function successWhere(
  filter: AnalyticsFilter,
  start: Date,
  end: Date,
): Prisma.TransactionWhereInput {
  return {
    status: "SUCCESS",
    occurredAt: { gte: start, lt: end },
    ...(filter.machineId ? { machineId: filter.machineId } : {}),
  };
}

async function summarizeRange(filter: AnalyticsFilter, start: Date, end: Date) {
  const where = successWhere(filter, start, end);

  const [agg, byPayment] = await Promise.all([
    prisma.transaction.aggregate({ where, _sum: { amount: true }, _count: true }),
    prisma.transaction.groupBy({ by: ["paymentMethod"], where, _sum: { amount: true } }),
  ]);

  const revenue = agg._sum.amount ?? 0;
  const salesCount = agg._count;

  const byMethod = Object.fromEntries(
    byPayment.map((row) => [row.paymentMethod, row._sum.amount ?? 0]),
  ) as Record<string, number>;

  return {
    revenue,
    salesCount,
    cashRevenue: byMethod.CASH ?? 0,
    cardRevenue: byMethod.CARD ?? 0,
    sbpRevenue: byMethod.SBP ?? 0,
    otherRevenue: byMethod.OTHER ?? 0,
  };
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return null; // нет корректной базы для сравнения — не показываем фиктивный процент
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export async function getAnalyticsSummary(filter: AnalyticsFilter): Promise<AnalyticsSummary> {
  const { start, end } =
    filter.period === "custom" && filter.customRange
      ? filter.customRange
      : getPeriodRange(filter.period);

  const current = await summarizeRange(filter, start, end);
  const averageCheck =
    current.salesCount > 0 ? Math.round(current.revenue / current.salesCount) : 0;

  const prevRange = filter.period === "custom" ? null : getPreviousPeriodRange(filter.period);
  let comparison: AnalyticsSummary["comparison"] = null;

  if (prevRange) {
    const previous = await summarizeRange(filter, prevRange.start, prevRange.end);
    comparison = {
      revenueChangePct: pctChange(current.revenue, previous.revenue),
      salesChangePct: pctChange(current.salesCount, previous.salesCount),
    };
  }

  return { ...current, averageCheck, comparison };
}

export interface RevenuePoint {
  date: string; // ISO
  revenue: number; // копейки
  salesCount: number;
}

/** Разбивка выручки по дням (period=day..month) либо по месяцам (period=year). */
export async function getRevenueSeries(filter: AnalyticsFilter): Promise<RevenuePoint[]> {
  const { start, end } =
    filter.period === "custom" && filter.customRange
      ? filter.customRange
      : getPeriodRange(filter.period);

  const where = successWhere(filter, start, end);
  const transactions = await prisma.transaction.findMany({
    where,
    select: { amount: true, occurredAt: true },
    orderBy: { occurredAt: "asc" },
  });

  const groupByMonth = filter.period === "year";
  const buckets = new Map<string, { revenue: number; salesCount: number }>();

  for (const tx of transactions) {
    const key = groupByMonth
      ? `${tx.occurredAt.getUTCFullYear()}-${String(tx.occurredAt.getUTCMonth() + 1).padStart(2, "0")}`
      : tx.occurredAt.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { revenue: 0, salesCount: 0 };
    bucket.revenue += tx.amount;
    bucket.salesCount += 1;
    buckets.set(key, bucket);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }));
}

/** Выручка за последние N дней (для графика на главной). */
export async function getLastNDaysRevenue(days = 7, machineId?: string): Promise<RevenuePoint[]> {
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);

  const where: Prisma.TransactionWhereInput = {
    status: "SUCCESS",
    occurredAt: { gte: start, lt: end },
    ...(machineId ? { machineId } : {}),
  };

  const transactions = await prisma.transaction.findMany({
    where,
    select: { amount: true, occurredAt: true },
  });

  const buckets = new Map<string, { revenue: number; salesCount: number }>();
  for (let i = 0; i < days; i++) {
    const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    buckets.set(d.toISOString().slice(0, 10), { revenue: 0, salesCount: 0 });
  }

  for (const tx of transactions) {
    const key = tx.occurredAt.toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.revenue += tx.amount;
      bucket.salesCount += 1;
    }
  }

  return Array.from(buckets.entries()).map(([date, v]) => ({ date, ...v }));
}
