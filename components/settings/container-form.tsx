"use client";

import { useActionState } from "react";
import { createContainerAction, type ActionState } from "@/app/(dashboard)/settings/actions";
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

export function ContainerForm({
  machines,
  liquids,
}: {
  machines: { id: string; name: string }[];
  liquids: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(createContainerAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="container-machineId">Автомат</Label>
        <Select name="machineId" required>
          <SelectTrigger id="container-machineId" className="sm:w-44">
            <SelectValue placeholder="Выберите автомат" />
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

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="container-name">Название ёмкости</Label>
        <Input
          id="container-name"
          name="name"
          placeholder="Ёмкость №5"
          required
          className="sm:w-40"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="container-liquidId">Аромат</Label>
        <Select name="liquidId">
          <SelectTrigger id="container-liquidId" className="sm:w-40">
            <SelectValue placeholder="Не выбран" />
          </SelectTrigger>
          <SelectContent>
            {liquids.map((l) => (
              <SelectItem key={l.id} value={l.id}>
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="container-threshold">Порог, %</Label>
        <Input
          id="container-threshold"
          name="threshold"
          type="number"
          min={0}
          max={100}
          defaultValue={20}
          className="w-24"
        />
      </div>

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Добавление…" : "Добавить ёмкость"}
      </Button>

      {state.error && <p className="text-destructive text-sm sm:basis-full">{state.error}</p>}
    </form>
  );
}
