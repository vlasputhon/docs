"use client";

import { useActionState } from "react";
import { refillContainerAction } from "@/app/(dashboard)/settings/actions";
import type { ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: ActionState = {};

export function RefillContainerForm({ containerId }: { containerId: string }) {
  const [state, formAction, pending] = useActionState(refillContainerAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
      <input type="hidden" name="containerId" value={containerId} />
      <Input
        type="number"
        name="quantityLiters"
        step="0.1"
        min="0.1"
        placeholder="Литров"
        required
        className="w-24"
      />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Заправка…" : "Заправить"}
      </Button>
      {state.error && <p className="text-xs text-destructive sm:basis-full">{state.error}</p>}
      {state.success && <p className="text-xs text-success sm:basis-full">{state.success}</p>}
    </form>
  );
}
