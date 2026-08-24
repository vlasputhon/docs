import { prisma } from "@/lib/db/prisma";
import {
  getAnalyticsSummary,
  getRevenueSeries,
  type AnalyticsSummary,
} from "@/lib/analytics/service";
import { formatRubles } from "@/lib/money";
import { statusLabel } from "@/lib/machines/service";
import { broadcastToOwner } from "./service";

function paymentBreakdownText(s: AnalyticsSummary): string {
  return [
    `💳 Карты: ${formatRubles(s.cardRevenue)}`,
    `🟢 СБП: ${formatRubles(s.sbpRevenue)}`,
    `💵 Наличные: ${formatRubles(s.cashRevenue)}`,
  ].join("\n");
}

async function machinesAttentionText(): Promise<string> {
  const machines = await prisma.machine.findMany({
    where: { lifecycle: "ACTIVE", status: { in: ["WARNING", "ERROR"] } },
    include: { containers: { include: { liquid: true } } },
  });

  if (machines.length === 0) return "";

  const lines = ["", "⚠️ Требуют внимания:", ""];
  for (const m of machines) {
    lines.push(`${m.name} — ${statusLabel(m.status)}`);
    for (const c of m.containers.filter((c) => c.status === "LOW_LEVEL")) {
      lines.push(`  Аромат «${c.liquid?.name ?? c.name}» — низкий уровень жидкости.`);
    }
  }
  return lines.join("\n");
}

export async function buildDailyReportText(): Promise<string> {
  const summary = await getAnalyticsSummary({ period: "today" });
  const machinesCount = await prisma.machine.count({ where: { lifecycle: "ACTIVE" } });
  const attention = await machinesAttentionText();

  return [
    "📊 ОТЧЁТ ЗА ДЕНЬ",
    "",
    `Автоматов: ${machinesCount}`,
    "",
    `Продаж: ${summary.salesCount}`,
    `Выручка: ${formatRubles(summary.revenue)}`,
    `Средний чек: ${formatRubles(summary.averageCheck)}`,
    "",
    paymentBreakdownText(summary),
    attention,
  ]
    .filter((l) => l !== undefined)
    .join("\n");
}

export async function sendDailyReport() {
  const text = await buildDailyReportText();
  return broadcastToOwner(text);
}

export async function buildMonthlyReportText(): Promise<string> {
  const summary = await getAnalyticsSummary({ period: "month" });
  const series = await getRevenueSeries({ period: "month" });

  const changeLine =
    summary.comparison?.revenueChangePct != null
      ? `\nК прошлому месяцу: ${summary.comparison.revenueChangePct > 0 ? "+" : ""}${summary.comparison.revenueChangePct}%`
      : "";

  const byDay = series
    .map(
      (p) =>
        `${p.date.slice(8, 10)}.${p.date.slice(5, 7)}: ${formatRubles(p.revenue)} (${p.salesCount})`,
    )
    .join("\n");

  return [
    "📆 ОТЧЁТ ЗА МЕСЯЦ",
    "",
    `Продаж: ${summary.salesCount}`,
    `Выручка: ${formatRubles(summary.revenue)}`,
    `Средний чек: ${formatRubles(summary.averageCheck)}${changeLine}`,
    "",
    paymentBreakdownText(summary),
    "",
    "По дням:",
    byDay || "нет данных",
  ].join("\n");
}

export async function sendMonthlyReport() {
  return broadcastToOwner(await buildMonthlyReportText());
}

export async function buildYearlyReportText(): Promise<string> {
  const summary = await getAnalyticsSummary({ period: "year" });
  const series = await getRevenueSeries({ period: "year" });

  const monthNames = [
    "янв",
    "фев",
    "мар",
    "апр",
    "май",
    "июн",
    "июл",
    "авг",
    "сен",
    "окт",
    "ноя",
    "дек",
  ];

  const byMonth = series
    .map(
      (p) =>
        `${monthNames[Number(p.date.slice(5, 7)) - 1]}: ${formatRubles(p.revenue)} (${p.salesCount})`,
    )
    .join("\n");

  return [
    "📅 ОТЧЁТ ЗА ГОД",
    "",
    `Продаж: ${summary.salesCount}`,
    `Выручка: ${formatRubles(summary.revenue)}`,
    `Средний чек: ${formatRubles(summary.averageCheck)}`,
    "",
    paymentBreakdownText(summary),
    "",
    "По месяцам:",
    byMonth || "нет данных",
  ].join("\n");
}

export async function sendYearlyReport() {
  return broadcastToOwner(await buildYearlyReportText());
}
