"use client";

import { useActionState } from "react";
import { receiveStockAction, type ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const initialState: ActionState = {};

export function ReceiveStockForm({ liquids }: { liquids: { id: string; name: string; manufacturer: string | null }[] }) {
  const [state, formAction, pending] = useActionState(receiveStockAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="receive-liquidId">Химия</Label>
        <Select name="liquidId" required>
          <SelectTrigger id="receive-liquidId" className="sm:w-52">
            <SelectValue placeholder="Выберите аромат" />
          </SelectTrigger>
          <SelectContent>
            {liquids.map((l) => (
              <SelectItem key={l.id} value={l.id}>
                {l.name}
                {l.manufacturer ? ` (${l.manufacturer})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="receive-quantity">Количество, л</Label>
        <Input
          id="receive-quantity"
          name="quantityLiters"
          type="number"
          min="0.1"
          step="0.1"
          required
          className="w-28"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="receive-price">Цена за литр, ₽</Label>
        <Input
          id="receive-price"
          name="priceRubles"
          type="number"
          min="0"
          step="0.01"
          placeholder="Необязательно"
          className="w-32"
        />
      </div>

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Оформление…" : "Оприходовать"}
      </Button>

      {state.error && <p className="text-sm text-destructive sm:basis-full">{state.error}</p>}
      {state.success && <p className="text-sm text-success sm:basis-full">{state.success}</p>}
    </form>
  );
}
