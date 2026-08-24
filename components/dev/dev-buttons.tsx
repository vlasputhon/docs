"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  devCreateSaleAction,
  devSetSensorLowAction,
  devSetSensorNormalAction,
  devControllerOfflineAction,
  devControllerOnlineAction,
} from "@/app/(dashboard)/dev/actions";

function DevButton({ label, onRun }: { label: string; onRun: () => Promise<void> }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => startTransition(onRun)}
    >
      {label}
    </Button>
  );
}

export function CreateSaleButton({ machineId }: { machineId: string }) {
  return <DevButton label="Тестовая продажа" onRun={() => devCreateSaleAction(machineId)} />;
}

export function SensorButtons({ sensorId }: { sensorId: string }) {
  return (
    <div className="flex gap-2">
      <DevButton label="→ LOW_LEVEL" onRun={() => devSetSensorLowAction(sensorId)} />
      <DevButton label="→ NORMAL" onRun={() => devSetSensorNormalAction(sensorId)} />
    </div>
  );
}

export function ControllerButtons({ controllerId }: { controllerId: string }) {
  return (
    <div className="flex gap-2">
      <DevButton label="→ Offline" onRun={() => devControllerOfflineAction(controllerId)} />
      <DevButton label="→ Online" onRun={() => devControllerOnlineAction(controllerId)} />
    </div>
  );
}
