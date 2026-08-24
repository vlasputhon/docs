import { prisma } from "@/lib/db/prisma";
import { isTelegramConfigured } from "@/lib/telegram/service";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/states";
import { TelegramSettingsForm } from "@/components/telegram/telegram-settings-form";
import { formatDateTimeRu } from "@/lib/time";

export default async function TelegramPage() {
  const [account, configured, notifications] = await Promise.all([
    prisma.telegramAccount.findFirst(),
    Promise.resolve(isTelegramConfigured()),
    prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
  ]);

  return (
    <div>
      <PageHeader title="Telegram" description="Уведомления и отчёты в Telegram-бота." />

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Статус</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Badge variant={configured ? "success" : "warning"}>
            {configured ? "Бот настроен" : "Mock-режим (TELEGRAM_BOT_TOKEN не задан)"}
          </Badge>
          <Badge variant={account ? "success" : "unknown"}>
            {account ? `Привязан: @${account.username ?? account.chatId}` : "Аккаунт не привязан"}
          </Badge>
        </CardContent>
      </Card>

      {!account ? (
        <EmptyState
          title="Telegram-аккаунт не привязан"
          description="Откройте бота и отправьте команду /start, чтобы привязать аккаунт и начать получать отчёты и уведомления."
        />
      ) : (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Настройки уведомлений</CardTitle>
          </CardHeader>
          <CardContent>
            <TelegramSettingsForm
              settings={{
                notifyLowLiquid: account.notifyLowLiquid,
                notifyMachineError: account.notifyMachineError,
                notifyStatusChange: account.notifyStatusChange,
                notifyControllerOffline: account.notifyControllerOffline,
                dailyReportEnabled: account.dailyReportEnabled,
                dailyReportTime: account.dailyReportTime,
              }}
            />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Последние уведомления</CardTitle>
        </CardHeader>
        <CardContent>
          {notifications.length === 0 ? (
            <p className="text-muted-foreground text-sm">Уведомлений ещё не было.</p>
          ) : (
            <ul className="divide-border flex flex-col divide-y">
              {notifications.map((n) => (
                <li key={n.id} className="flex flex-col gap-0.5 py-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{n.title}</span>
                    <span className="text-muted-foreground shrink-0 text-xs">
                      {formatDateTimeRu(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-xs whitespace-pre-line">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
