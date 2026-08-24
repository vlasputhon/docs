"use client";

import { useActionState } from "react";
import { createMachineAction, type MachineFormState } from "@/app/(dashboard)/automats/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: MachineFormState = {};

export function MachineCreateForm() {
  const [state, formAction, pending] = useActionState(createMachineAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Название</Label>
        <Input id="name" name="name" required placeholder="Автомат №6" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="location">Адрес</Label>
        <Input id="location" name="location" required placeholder="ул. Примерная, 1" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="serialNumber">Серийный номер (опционально)</Label>
        <Input id="serialNumber" name="serialNumber" placeholder="DF-0006" />
      </div>

      {state.error && (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Сохранение…" : "Добавить автомат"}
      </Button>
    </form>
  );
}
