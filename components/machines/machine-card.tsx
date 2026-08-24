import Link from "next/link";
import { MapPin, Cpu } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { formatDateTimeRu } from "@/lib/time";
import type { HealthStatus } from "@/components/dashboard/status-badge";

export interface MachineCardData {
  id: string;
  name: string;
  location: string;
  status: HealthStatus;
  vendotekExternalId?: string | null;
  lastSyncAt?: Date | null;
}

export function MachineCard({ machine }: { machine: MachineCardData }) {
  return (
    <Link href={`/automats/${machine.id}`}>
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-foreground text-base font-semibold">{machine.name}</h3>
            <StatusBadge status={machine.status} />
          </div>

          <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{machine.location}</span>
          </div>

          {machine.vendotekExternalId && (
            <div className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <Cpu className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Vendotek ID: {machine.vendotekExternalId}</span>
            </div>
          )}

          <p className="text-muted-foreground text-xs">
            {machine.lastSyncAt
              ? `Синхронизация: ${formatDateTimeRu(machine.lastSyncAt)}`
              : "Синхронизация ещё не выполнялась"}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
