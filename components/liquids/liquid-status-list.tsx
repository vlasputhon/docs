import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/states";
import { liquidStatusDot, liquidStatusLabel } from "./liquid-status";
import type { ContainerStatus } from "@prisma/client";

export interface LiquidStatusItem {
  id: string;
  name: string;
  status: ContainerStatus;
}

export function LiquidStatusList({ containers }: { containers: LiquidStatusItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Жидкости</CardTitle>
      </CardHeader>
      <CardContent>
        {containers.length === 0 ? (
          <EmptyState
            title="Ёмкости ещё не добавлены"
            description="Добавьте ёмкости в разделе «Жидкости»."
          />
        ) : (
          <ul className="flex flex-col gap-1">
            {containers.map((c) => (
              <li
                key={c.id}
                className="flex min-h-11 items-center justify-between gap-2.5 rounded-lg px-2 py-2 text-sm"
                title={liquidStatusLabel(c.status)}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span aria-hidden="true">{liquidStatusDot(c.status)}</span>
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="text-muted-foreground hidden shrink-0 text-xs sm:inline">
                  {liquidStatusLabel(c.status)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
