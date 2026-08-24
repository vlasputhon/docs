"use client";

import { useActionState } from "react";
import { updateSystemSettingsAction, type ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function SystemSettingsForm({
  sensorDebounceMs,
  controllerOfflineThresholdMs,
}: {
  sensorDebounceMs: number;
  controllerOfflineThresholdMs: number;
}) {
  const [state, formAction, pending] = useActionState(updateSystemSettingsAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="sensorDebounceMs">Debounce датчика (мс)</Label>
        <Input
          id="sensorDebounceMs"
          name="sensorDebounceMs"
          type="number"
          min={0}
          max={600000}
          defaultValue={sensorDebounceMs}
          className="w-40"
        />
        <p className="text-muted-foreground text-xs">
          REQUIRES HARDWARE TEST: точное значение уточняется на реальном оборудовании.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="controllerOfflineThresholdMs">Порог offline контроллера (мс)</Label>
        <Input
          id="controllerOfflineThresholdMs"
          name="controllerOfflineThresholdMs"
          type="number"
          min={60000}
          max={86400000}
          defaultValue={controllerOfflineThresholdMs}
          className="w-40"
        />
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      {state.success && <p className="text-success text-sm">{state.success}</p>}

      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? "Сохранение…" : "Сохранить"}
      </Button>
    </form>
  );
}
