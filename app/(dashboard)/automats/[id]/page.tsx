import { notFound } from "next/navigation";
import { getMachineDetail } from "@/lib/machines/service";
import { getAnalyticsSummary } from "@/lib/analytics/service";
import { listLiquids } from "@/lib/liquids/service";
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
import { MachineCommentForm } from "@/components/machines/machine-comment-form";
import { DeleteMachineButton } from "@/components/machines/delete-machine-button";
import { RefillContainerForm } from "@/components/machines/refill-container-form";
import { AddContainerForm } from "@/components/machines/add-container-form";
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
  const period = (VALID_PERIODS.includes(rawPeriod as PeriodKey) ? rawPeriod : "month") as PeriodKey;

  const machine = await getMachineDetail(id);
  if (!machine) notFound();

  const [summary, liquids] = await Promise.all([
    getAnalyticsSummary({ period, machineId: id }),
    listLiquids(),
  ]);
  const archiveWithId = archiveMachineAction.bind(null, id);

  const sortedContainers = [...machine.containers].sort(
    (a, b) => (a.position ?? 999) - (b.position ?? 999),
  );
  const nextPosition = sortedContainers.length + 1;

  return (
    <div>
      <PageHeader title={machine.name} actions={<PeriodSelector value={period} />} />

      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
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

      <div className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Комментарий</CardTitle>
          </CardHeader>
          <CardContent>
            <MachineCommentForm machineId={machine.id} initialComment={machine.comment ?? ""} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Химия</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {sortedContainers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ёмкости не добавлены.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {sortedContainers.map((c) => (
                  <li key={c.id} className="flex flex-col gap-1.5 py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 truncate font-medium">
                        <span className="text-xs text-muted-foreground">№{c.position ?? "—"}</span>
                        <span aria-hidden="true">{liquidStatusDot(c.status)}</span>
                        {c.liquid?.name ?? c.name}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {liquidStatusLabel(c.status)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        {c.liquid?.manufacturer ? `Производитель: ${c.liquid.manufacturer}` : "Производитель не указан"}
                        {" · "}
                        {c.lastRefilledAt
                          ? `Заправлено: ${formatDateTimeRu(c.lastRefilledAt)}`
                          : "Ещё не заправлялась"}
                      </span>
                    </div>
                    <RefillContainerForm containerId={c.id} />
                  </li>
                ))}
              </ul>
            )}

            <div className="border-t border-border pt-3">
              <p className="mb-2 text-sm font-medium">Добавить ёмкость</p>
              <AddContainerForm
                machineId={machine.id}
                nextPosition={nextPosition}
                liquids={liquids.map((l) => ({ id: l.id, name: l.name }))}
              />
            </div>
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
                  {machine.controller.lastSeenAt ? formatDateTimeRu(machine.controller.lastSeenAt) : "—"}
                </dd>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">Контроллер не привязан.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div>
          <p className="text-sm font-medium">Последняя синхронизация Vendotek</p>
          <p className="text-sm text-muted-foreground">
            {machine.vendotekTerminal?.lastSyncAt
              ? formatDateTimeRu(machine.vendotekTerminal.lastSyncAt)
              : "ещё не выполнялась"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <form action={archiveWithId}>
            <Button type="submit" variant="outline" size="sm">
              <Archive className="size-4" />
              Архивировать
            </Button>
          </form>
          <DeleteMachineButton machineId={machine.id} machineName={machine.name} />
        </div>
      </div>
    </div>
  );
}
