import { listContainers } from "@/lib/liquids/service";
import { listMachines } from "@/lib/machines/service";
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

  const [containers, machines] = await Promise.all([
    listContainers(machineId),
    listMachines("all"),
  ]);

  const grouped = new Map<string, { machineName: string; items: typeof containers }>();
  for (const c of containers) {
    const key = c.machineId;
    if (!grouped.has(key)) grouped.set(key, { machineName: c.machine.name, items: [] });
    grouped.get(key)!.items.push(c);
  }

  return (
    <div>
      <PageHeader
        title="Жидкости"
        actions={
          <MachineFilter
            value={rawMachineId ?? "all"}
            machines={machines.map((m) => ({ id: m.id, name: m.name }))}
          />
        }
      />

      {grouped.size === 0 ? (
        <EmptyState
          title="Ёмкости не найдены"
          description="Добавьте ёмкости в настройках автомата."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {Array.from(grouped.entries()).map(([machineId, group]) => (
            <Card key={machineId}>
              <CardHeader>
                <CardTitle className="text-foreground text-sm font-semibold">
                  {group.machineName}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {group.items.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-sm"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span aria-hidden="true">{liquidStatusDot(c.status)}</span>
                        {c.liquid?.name ?? c.name}
                      </span>
                      <span className="text-muted-foreground shrink-0 text-xs">
                        {liquidStatusLabel(c.status)}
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
