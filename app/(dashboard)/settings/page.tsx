import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { getAllSettings } from "@/lib/settings/service";
import { listMachines } from "@/lib/machines/service";
import { listStock, listMovements, mlToLiters } from "@/lib/warehouse/service";
import { formatRubles } from "@/lib/money";
import { formatDateTimeRu } from "@/lib/time";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SimpleActionButton } from "@/components/settings/simple-action-button";
import { LiquidForm } from "@/components/settings/liquid-form";
import { ReceiveStockForm } from "@/components/settings/receive-stock-form";
import { ActiveToggle } from "@/components/settings/active-toggle";
import { LinkVendotekTerminalForm } from "@/components/settings/link-vendotek-terminal-form";
import { VendotekCsvImportForm } from "@/components/settings/vendotek-csv-import-form";
import { ArrowDownToLine, Beaker } from "lucide-react";
import { testVendotekConnectionAction, syncVendotekNowAction } from "./actions";

export default async function SettingsPage() {
  const [session, settings, machines, stock, movements, terminals] = await Promise.all([
    getSession(),
    getAllSettings(),
    listMachines("all"),
    listStock(),
    listMovements(undefined, 20),
    prisma.vendotekTerminal.findMany({ include: { machine: true }, orderBy: { externalId: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title="Настройки" />

      <Tabs defaultValue="vendotek">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="vendotek">Vendotek</TabsTrigger>
          <TabsTrigger value="telegram">Telegram</TabsTrigger>
          <TabsTrigger value="machines">Аппараты</TabsTrigger>
          <TabsTrigger value="warehouse">Склад химии</TabsTrigger>
          <TabsTrigger value="profile">Профиль</TabsTrigger>
        </TabsList>

        <TabsContent value="vendotek">
          <Card>
            <CardHeader>
              <CardTitle>Vendotek</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Badge variant={settings.demoMode ? "warning" : "success"}>
                {settings.demoMode ? "DEMO_MODE: MockVendotekAdapter" : "Реальный API Vendotek"}
              </Badge>

              <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
                {terminals.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <span>
                      {t.machine.name} — {t.externalId}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t.lastSyncAt
                        ? `синхр.: ${formatDateTimeRu(t.lastSyncAt)}`
                        : "не синхронизирован"}
                      {t.lastSyncError && (
                        <span className="text-destructive"> · {t.lastSyncError}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3">
                <SimpleActionButton
                  label="Проверить подключение"
                  action={testVendotekConnectionAction}
                />
                <SimpleActionButton
                  label="Синхронизировать сейчас"
                  pendingLabel="Синхронизация…"
                  action={syncVendotekNowAction}
                  variant="default"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Привязать терминал</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-3 text-sm text-muted-foreground">
                Укажите Terminal ID вашего реального терминала (из личного кабинета TMS, напр.
                VP487017), чтобы транзакции из отчётов ниже попадали в нужный аппарат.
              </p>
              <LinkVendotekTerminalForm machines={machines.map((m) => ({ id: m.id, name: m.name }))} />
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Импорт отчёта Vendotek (CSV)</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Vendotek не предоставляет API для автоматического получения продаж — только
                веб-кабинет TMS с ручной выгрузкой отчёта. Выгрузите отчёт TDO или TDU (Отчёты →
                выбрать даты → Экспорт → CSV) и загрузите файл здесь. Повторная загрузка того же
                или пересекающегося периода не создаёт дублей.
              </p>
              <VendotekCsvImportForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="telegram">
          <Card>
            <CardHeader>
              <CardTitle>Telegram</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Настройки уведомлений, привязка аккаунта и время ежедневного отчёта — на отдельной
                странице.
              </p>
              <Button asChild size="sm" className="self-start">
                <Link href="/telegram">Открыть настройки Telegram</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="machines">
          <Card>
            <CardHeader>
              <CardTitle>Аппараты</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
                {machines.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <Link href={`/automats/${m.id}`} className="hover:underline">
                      {m.name} — {m.location}
                    </Link>
                    <StatusBadge status={m.status} />
                  </li>
                ))}
              </ul>
              <Button asChild size="sm" className="self-start">
                <Link href="/automats/new">Добавить аппарат</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="warehouse">
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Остатки на складе</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {stock.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Каталог химии пуст — добавьте первый аромат ниже.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
                    {stock.map(({ liquid, quantityMl, low }) => (
                      <li
                        key={liquid.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                      >
                        <span className="flex items-center gap-2">
                          <Beaker className="size-4 text-muted-foreground" aria-hidden="true" />
                          <span>
                            {liquid.name}
                            {liquid.manufacturer && (
                              <span className="text-muted-foreground"> · {liquid.manufacturer}</span>
                            )}
                            {liquid.pricePerLiterKopecks != null && (
                              <span className="text-muted-foreground">
                                {" "}
                                · {formatRubles(liquid.pricePerLiterKopecks)}/л
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <Badge variant={low ? "warning" : "success"}>
                            {mlToLiters(quantityMl)} л{low ? " · мало" : ""}
                          </Badge>
                          <ActiveToggle id={liquid.id} active={liquid.active} kind="liquid" />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="border-t border-border pt-4">
                  <p className="mb-2 text-sm font-medium">Добавить аромат в каталог</p>
                  <LiquidForm />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Приход (закупка химии)</CardTitle>
              </CardHeader>
              <CardContent>
                <ReceiveStockForm
                  liquids={stock.map(({ liquid }) => ({
                    id: liquid.id,
                    name: liquid.name,
                    manufacturer: liquid.manufacturer,
                  }))}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>История движений</CardTitle>
              </CardHeader>
              <CardContent>
                {movements.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Движений пока не было.</p>
                ) : (
                  <ul className="flex flex-col divide-y divide-border">
                    {movements.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                        <span className="flex items-center gap-2">
                          {m.type === "RECEIVED" ? (
                            <ArrowDownToLine className="size-4 text-success" aria-hidden="true" />
                          ) : (
                            <Beaker className="size-4 text-primary" aria-hidden="true" />
                          )}
                          <span>
                            {m.type === "RECEIVED" ? "Приход" : "Заправка"}:{" "}
                            {m.liquidStock.liquid.name}
                            {m.container ? ` → ${m.container.machine.name}, ${m.container.name}` : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {mlToLiters(m.quantityMl)} л · {formatDateTimeRu(m.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Профиль</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Имя</dt>
                <dd>{session?.name}</dd>
                <dt className="text-muted-foreground">Email</dt>
                <dd>{session?.email}</dd>
                <dt className="text-muted-foreground">Роль</dt>
                <dd>Владелец</dd>
              </dl>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
