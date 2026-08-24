"use client";

import { useActionState } from "react";
import { createContainerAction } from "@/app/(dashboard)/settings/actions";
import type { ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const initialState: ActionState = {};

export function AddContainerForm({
  machineId,
  nextPosition,
  liquids,
}: {
  machineId: string;
  nextPosition: number;
  liquids: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(createContainerAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <input type="hidden" name="machineId" value={machineId} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-container-position">№ слота</Label>
        <Input
          id="new-container-position"
          name="position"
          type="number"
          min={1}
          defaultValue={nextPosition}
          className="w-20"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-container-name">Название ёмкости</Label>
        <Input
          id="new-container-name"
          name="name"
          placeholder={`Ёмкость №${nextPosition}`}
          required
          className="sm:w-40"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-container-liquidId">Аромат</Label>
        <Select name="liquidId">
          <SelectTrigger id="new-container-liquidId" className="sm:w-44">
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

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Добавление…" : "Добавить ёмкость"}
      </Button>

      {state.error && <p className="text-sm text-destructive sm:basis-full">{state.error}</p>}
    </form>
  );
}
