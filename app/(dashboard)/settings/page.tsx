import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { getAllSettings } from "@/lib/settings/service";
import { listMachines } from "@/lib/machines/service";
import { listLiquids, listContainers } from "@/lib/liquids/service";
import { formatDateTimeRu } from "@/lib/time";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SimpleActionButton } from "@/components/settings/simple-action-button";
import { SystemSettingsForm } from "@/components/settings/system-settings-form";
import { ControllerForm } from "@/components/settings/controller-form";
import { RotateSecretButton } from "@/components/settings/rotate-secret-button";
import { LiquidForm } from "@/components/settings/liquid-form";
import { ContainerForm } from "@/components/settings/container-form";
import { ActiveToggle } from "@/components/settings/active-toggle";
import {
  testVendotekConnectionAction,
  syncVendotekNowAction,
  checkOfflineControllersAction,
} from "./actions";

export default async function SettingsPage() {
  const [session, settings, machines, liquids, containers, controllers, terminals] =
    await Promise.all([
      getSession(),
      getAllSettings(),
      listMachines("all"),
      listLiquids(),
      listContainers(),
      prisma.controller.findMany({ include: { machine: true }, orderBy: { name: "asc" } }),
      prisma.vendotekTerminal.findMany({
        include: { machine: true },
        orderBy: { externalId: "asc" },
      }),
    ]);

  return (
    <div>
      <PageHeader title="Настройки" />

      <Tabs defaultValue="vendotek">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="vendotek">Vendotek</TabsTrigger>
          <TabsTrigger value="telegram">Telegram</TabsTrigger>
          <TabsTrigger value="machines">Автоматы</TabsTrigger>
          <TabsTrigger value="containers">Ёмкости</TabsTrigger>
          <TabsTrigger value="controllers">Контроллеры</TabsTrigger>
          <TabsTrigger value="system">Система</TabsTrigger>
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

              <ul className="divide-border border-border flex flex-col divide-y rounded-lg border">
                {terminals.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <span>
                      {t.machine.name} — {t.externalId}
                    </span>
                    <span className="text-muted-foreground text-xs">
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
        </TabsContent>

        <TabsContent value="telegram">
          <Card>
            <CardHeader>
              <CardTitle>Telegram</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-muted-foreground text-sm">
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
              <CardTitle>Автоматы</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="divide-border border-border flex flex-col divide-y rounded-lg border">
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
                <Link href="/automats/new">Добавить автомат</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="containers">
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Жидкости</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ul className="divide-border border-border flex flex-col divide-y rounded-lg border">
                  {liquids.map((l) => (
                    <li
                      key={l.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                    >
                      <span>{l.name}</span>
                      <ActiveToggle id={l.id} active={l.active} kind="liquid" />
                    </li>
                  ))}
                </ul>
                <LiquidForm />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ёмкости</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ul className="divide-border border-border flex flex-col divide-y rounded-lg border">
                  {containers.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                    >
                      <span>
                        {c.machine.name} · {c.name} ({c.liquid?.name ?? "без аромата"}) · порог{" "}
                        {c.threshold}%
                      </span>
                      <ActiveToggle id={c.id} active={c.active} kind="container" />
                    </li>
                  ))}
                </ul>
                <ContainerForm
                  machines={machines.map((m) => ({ id: m.id, name: m.name }))}
                  liquids={liquids.map((l) => ({ id: l.id, name: l.name }))}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="controllers">
          <Card>
            <CardHeader>
              <CardTitle>Датчики и контроллеры</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <ul className="divide-border border-border flex flex-col divide-y rounded-lg border">
                {controllers.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p>
                        {c.name} ({c.deviceId}) {c.machine ? `— ${c.machine.name}` : ""}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        Последняя связь:{" "}
                        {c.lastSeenAt ? formatDateTimeRu(c.lastSeenAt) : "нет данных"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={
                          c.status === "ONLINE"
                            ? "OK"
                            : c.status === "OFFLINE"
                              ? "ERROR"
                              : "UNKNOWN"
                        }
                      />
                      <RotateSecretButton controllerId={c.id} />
                    </div>
                  </li>
                ))}
              </ul>

              <SimpleActionButton
                label="Проверить offline-контроллеры"
                action={checkOfflineControllersAction}
              />

              <div className="border-border border-t pt-4">
                <p className="mb-2 text-sm font-medium">Добавить контроллер</p>
                <ControllerForm machines={machines.map((m) => ({ id: m.id, name: m.name }))} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system">
          <Card>
            <CardHeader>
              <CardTitle>Система</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-muted-foreground text-sm">
                DEMO_MODE={String(settings.demoMode)} (переменная окружения, изменяется в .env)
              </p>
              <SystemSettingsForm
                sensorDebounceMs={settings.sensorDebounceMs}
                controllerOfflineThresholdMs={settings.controllerOfflineThresholdMs}
              />
            </CardContent>
          </Card>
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
