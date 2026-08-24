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
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="liquid-name">Аромат</Label>
        <Input id="liquid-name" name="name" placeholder="Мандарин" required className="sm:w-40" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="liquid-manufacturer">Производитель</Label>
        <Input
          id="liquid-manufacturer"
          name="manufacturer"
          placeholder="Например: AromaTech"
          className="sm:w-40"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="liquid-price">Цена за литр, ₽</Label>
        <Input
          id="liquid-price"
          name="priceRubles"
          type="number"
          min="0"
          step="0.01"
          placeholder="1200"
          className="w-28"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="liquid-description">Описание</Label>
        <Input
          id="liquid-description"
          name="description"
          placeholder="Необязательно"
          className="sm:w-48"
        />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Добавление…" : "Добавить в каталог"}
      </Button>
      {state.error && <p className="text-sm text-destructive sm:basis-full">{state.error}</p>}
    </form>
  );
}
