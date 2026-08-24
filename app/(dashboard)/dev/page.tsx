import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { liquidStatusLabel } from "@/components/liquids/liquid-status";
import { CreateSaleButton, SensorButtons, ControllerButtons } from "@/components/dev/dev-buttons";

export default async function DevSimulatorPage() {
  if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE === "false") {
    notFound();
  }

  const machines = await prisma.machine.findMany({
    where: { lifecycle: "ACTIVE" },
    include: {
      controller: {
        include: { sensors: { include: { container: { include: { liquid: true } } } } },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Dev-симулятор"
        description="Доступен только при DEMO_MODE=true. Позволяет вручную вызывать события IoT/Vendotek без реального оборудования."
      />

      <div className="flex flex-col gap-4">
        {machines.map((m) => (
          <Card key={m.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-foreground text-sm font-semibold">{m.name}</CardTitle>
              <StatusBadge status={m.status} />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground text-sm">Vendotek</span>
                <CreateSaleButton machineId={m.id} />
              </div>

              {m.controller && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground text-sm">
                    Контроллер {m.controller.deviceId} ({m.controller.status})
                  </span>
                  <ControllerButtons controllerId={m.controller.id} />
                </div>
              )}

              {m.controller?.sensors
                .filter((s) => s.containerId)
                .map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground text-sm">
                      {s.container?.liquid?.name ?? s.name} —{" "}
                      {s.container ? liquidStatusLabel(s.container.status) : ""}
                    </span>
                    <SensorButtons sensorId={s.id} />
                  </div>
                ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
