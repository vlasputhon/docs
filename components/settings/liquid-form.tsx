"use client";

import { useActionState } from "react";
import { createLiquidAction, type ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = {};

export function LiquidForm() {
  const [state, formAction, pending] = useActionState(createLiquidAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="liquid-name">Название</Label>
        <Input id="liquid-name" name="name" placeholder="Мандарин" required className="sm:w-44" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="liquid-description">Описание</Label>
        <Input
          id="liquid-description"
          name="description"
          placeholder="Необязательно"
          className="sm:w-56"
        />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Добавление…" : "Добавить жидкость"}
      </Button>
      {state.error && <p className="text-destructive text-sm sm:basis-full">{state.error}</p>}
    </form>
  );
}
