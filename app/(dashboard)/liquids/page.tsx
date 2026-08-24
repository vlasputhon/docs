import { listContainers } from "@/lib/liquids/service";
import { listMachines } from "@/lib/machines/service";
import { formatDateTimeRu } from "@/lib/time";
import { PageHeader } from "@/components/dashboard/page-header";
import { MachineFilter } from "@/components/dashboard/machine-filter";
import { EmptyState } from "@/components/dashboard/states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { liquidStatusDot, liquidStatusLabel } from "@/components/liquids/liquid-status";

export default async function LiquidsPage({
  searchParams,
}: {
  searchParams: Promise<{ machineId?: string }>;
}) {
  const { machineId: rawMachineId } = await searchParams;
  const machineId = rawMachineId && rawMachineId !== "all" ? rawMachineId : undefined;

  const [containers, machines] = await Promise.all([listContainers(machineId), listMachines("all")]);

  const grouped = new Map<string, { machineName: string; items: typeof containers }>();
  for (const c of containers) {
    const key = c.machineId;
    if (!grouped.has(key)) grouped.set(key, { machineName: c.machine.name, items: [] });
    grouped.get(key)!.items.push(c);
  }

  return (
    <div>
      <PageHeader
        title="Химия"
        actions={
          <MachineFilter value={rawMachineId ?? "all"} machines={machines.map((m) => ({ id: m.id, name: m.name }))} />
        }
      />

      {grouped.size === 0 ? (
        <EmptyState title="Ёмкости не найдены" description="Добавьте ёмкости на странице аппарата." />
      ) : (
        <div className="flex flex-col gap-4">
          {Array.from(grouped.entries()).map(([machineId, group]) => (
            <Card key={machineId}>
              <CardHeader>
                <CardTitle className="text-sm font-semibold text-foreground">{group.machineName}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col divide-y divide-border">
                  {group.items.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2 py-2.5 text-sm"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="text-xs text-muted-foreground">№{c.position ?? "—"}</span>
                        <span aria-hidden="true">{liquidStatusDot(c.status)}</span>
                        {c.liquid?.name ?? c.name}
                        {c.liquid?.manufacturer && (
                          <span className="text-xs text-muted-foreground">({c.liquid.manufacturer})</span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                        <span>{liquidStatusLabel(c.status)}</span>
                        <span>
                          {c.lastRefilledAt
                            ? `Заправлено: ${formatDateTimeRu(c.lastRefilledAt)}`
                            : "Не заправлялась"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
