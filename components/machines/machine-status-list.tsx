import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { statusDot } from "@/components/dashboard/status-badge";
import type { HealthStatus } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/states";

export interface MachineStatusItem {
  id: string;
  name: string;
  status: HealthStatus;
}

export function MachineStatusList({ machines }: { machines: MachineStatusItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Состояние автоматов</CardTitle>
      </CardHeader>
      <CardContent>
        {machines.length === 0 ? (
          <EmptyState
            title="Автоматы ещё не добавлены"
            description="Добавьте первый автомат в разделе «Автоматы»."
          />
        ) : (
          <ul className="flex flex-col gap-1">
            {machines.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/automats/${m.id}`}
                  className="hover:bg-muted flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-2 text-sm"
                >
                  <span aria-hidden="true">{statusDot(m.status)}</span>
                  <span className="truncate">{m.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
