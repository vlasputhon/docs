import { notFound } from "next/navigation";
import { getMachineDetail } from "@/lib/machines/service";
import { getAnalyticsSummary } from "@/lib/analytics/service";
import { formatRubles } from "@/lib/money";
import { formatDateTimeRu } from "@/lib/time";
import { PageHeader } from "@/components/dashboard/page-header";
import { PeriodSelector } from "@/components/dashboard/period-selector";
import { MetricCard } from "@/components/dashboard/metric-card";
import { PaymentBreakdown } from "@/components/dashboard/payment-breakdown";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { liquidStatusDot, liquidStatusLabel } from "@/components/liquids/liquid-status";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Cpu, Wallet, ShoppingCart, Receipt, Archive } from "lucide-react";
import type { PeriodKey } from "@/lib/time";
import { archiveMachineAction } from "../actions";

const VALID_PERIODS: PeriodKey[] = ["today", "yesterday", "week", "month", "year"];

export default async function MachineDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ period?: string }>;
}) {
  const { id } = await params;
  const { period: rawPeriod } = await searchParams;
  const period = (
    VALID_PERIODS.includes(rawPeriod as PeriodKey) ? rawPeriod : "month"
  ) as PeriodKey;

  const machine = await getMachineDetail(id);
  if (!machine) notFound();

  const summary = await getAnalyticsSummary({ period, machineId: id });
  const archiveWithId = archiveMachineAction.bind(null, id);

  return (
    <div>
      <PageHeader title={machine.name} actions={<PeriodSelector value={period} />} />

      <div className="text-muted-foreground mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="flex items-center gap-1.5">
          <MapPin className="size-4" aria-hidden="true" />
          {machine.location}
        </span>
        {machine.vendotekTerminal && (
          <span className="flex items-center gap-1.5">
            <Cpu className="size-4" aria-hidden="true" />
            Vendotek ID: {machine.vendotekTerminal.externalId}
          </span>
        )}
        <StatusBadge status={machine.status} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard title="Выручка" value={formatRubles(summary.revenue)} icon={Wallet} />
        <MetricCard title="Продажи" value={String(summary.salesCount)} icon={ShoppingCart} />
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
        <Card>
          <CardHeader>
            <CardTitle>Жидкости</CardTitle>
          </CardHeader>
          <CardContent>
            {machine.containers.length === 0 ? (
              <p className="text-muted-foreground text-sm">Ёмкости не добавлены.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {machine.containers.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span aria-hidden="true">{liquidStatusDot(c.status)}</span>
                      {c.liquid?.name ?? c.name}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {liquidStatusLabel(c.status)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Контроллер</CardTitle>
          </CardHeader>
          <CardContent>
            {machine.controller ? (
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Устройство</dt>
                <dd>{machine.controller.deviceId}</dd>
                <dt className="text-muted-foreground">Статус</dt>
                <dd>
                  <StatusBadge
                    status={
                      machine.controller.status === "ONLINE"
                        ? "OK"
                        : machine.controller.status === "OFFLINE"
                          ? "ERROR"
                          : "UNKNOWN"
                    }
                  />
                </dd>
                <dt className="text-muted-foreground">Прошивка</dt>
                <dd>{machine.controller.firmwareVersion ?? "—"}</dd>
                <dt className="text-muted-foreground">Последняя связь</dt>
                <dd>
                  {machine.controller.lastSeenAt
                    ? formatDateTimeRu(machine.controller.lastSeenAt)
                    : "—"}
                </dd>
              </dl>
            ) : (
              <p className="text-muted-foreground text-sm">Контроллер не привязан.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="border-border bg-card mt-6 flex items-center justify-between rounded-xl border p-4">
        <div>
          <p className="text-sm font-medium">Последняя синхронизация Vendotek</p>
          <p className="text-muted-foreground text-sm">
            {machine.vendotekTerminal?.lastSyncAt
              ? formatDateTimeRu(machine.vendotekTerminal.lastSyncAt)
              : "ещё не выполнялась"}
          </p>
        </div>
        <form action={archiveWithId}>
          <Button type="submit" variant="outline" size="sm">
            <Archive className="size-4" />
            Архивировать
          </Button>
        </form>
      </div>
    </div>
  );
}
