"use client";

import { useActionState } from "react";
import { createControllerAction, type ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const initialState: ActionState = {};

export function ControllerForm({ machines }: { machines: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createControllerAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ctrl-name">Название</Label>
        <Input
          id="ctrl-name"
          name="name"
          placeholder="Контроллер №6"
          required
          className="sm:w-40"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ctrl-deviceId">ID устройства</Label>
        <Input
          id="ctrl-deviceId"
          name="deviceId"
          placeholder="CTRL-006"
          required
          className="sm:w-32"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ctrl-machineId">Автомат</Label>
        <Select name="machineId">
          <SelectTrigger id="ctrl-machineId" className="sm:w-44">
            <SelectValue placeholder="Не привязан" />
          </SelectTrigger>
          <SelectContent>
            {machines.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Создание…" : "Добавить контроллер"}
      </Button>

      {state.error && <p className="text-destructive text-sm sm:basis-full">{state.error}</p>}
      {state.success && (
        <p className="text-success text-sm sm:basis-full">
          {state.success}
          {state.data?.secret && (
            <code className="bg-muted text-foreground mt-1 block w-fit rounded-md px-2 py-1 font-mono text-xs">
              {state.data.secret}
            </code>
          )}
        </p>
      )}
    </form>
  );
}
