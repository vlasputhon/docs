"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRubles, kopecksToRubles } from "@/lib/money";

export interface RevenueChartPoint {
  date: string;
  revenue: number;
  salesCount: number;
}

type Metric = "revenue" | "salesCount";

/** Округляет вверх до "красивого" числа (1/2/5 × 10^n) для верхней границы оси. */
function niceMax(value: number): number {
  const exponent = Math.floor(Math.log10(value));
  const magnitude = 10 ** exponent;
  const fraction = value / magnitude;
  const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return niceFraction * magnitude;
}

function formatAxisLabel(date: string) {
  if (date.length === 7) {
    const [, month] = date.split("-");
    const names = [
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
    return names[Number(month) - 1];
  }
  const [, month, day] = date.split("-");
  return `${day}.${month}`;
}

function TrendChart({
  title,
  data,
  metric,
  valueFormatter,
  axisFormatter,
}: {
  title: string;
  data: RevenueChartPoint[];
  metric: Metric;
  valueFormatter: (v: number) => string;
  /** Компактное форматирование для подписей оси Y (без символа валюты — иначе не помещается). */
  axisFormatter: (v: number) => string;
}) {
  const hasData = data.some((d) => d[metric] > 0);
  const gradientId = `${metric}Fill`;

  // Recharts domain=[0, "dataMax"] в сочетании с кастомным tickFormatter
  // в некоторых версиях даёт немонотонные тики — считаем шкалу вручную.
  const rawMax = Math.max(0, ...data.map((d) => d[metric]));
  const axisMax = rawMax === 0 ? 1 : niceMax(rawMax);
  const ticks = [0, axisMax * 0.25, axisMax * 0.5, axisMax * 0.75, axisMax];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <div className="text-muted-foreground flex h-56 items-center justify-center text-sm">
            Нет данных за выбранный период
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatAxisLabel}
                  tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="number"
                  domain={[0, axisMax]}
                  ticks={ticks}
                  allowDecimals={false}
                  tickFormatter={axisFormatter}
                  tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(value) => valueFormatter(Number(value ?? 0))}
                  labelFormatter={(label) => formatAxisLabel(String(label ?? ""))}
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const compactNumber = new Intl.NumberFormat("ru-RU", { notation: "compact", maximumFractionDigits: 1 });

export function RevenueChart({ title, data }: { title: string; data: RevenueChartPoint[] }) {
  return (
    <TrendChart
      title={title}
      data={data}
      metric="revenue"
      valueFormatter={(v) => formatRubles(v)}
      axisFormatter={(v) => compactNumber.format(kopecksToRubles(v))}
    />
  );
}

export function SalesChart({ title, data }: { title: string; data: RevenueChartPoint[] }) {
  return (
    <TrendChart
      title={title}
      data={data}
      metric="salesCount"
      valueFormatter={(v) => `${v}`}
      axisFormatter={(v) => compactNumber.format(v)}
    />
  );
}
