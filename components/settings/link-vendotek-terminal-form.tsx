"use client";

import { useActionState } from "react";
import { linkVendotekTerminalAction, type ActionState } from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const initialState: ActionState = {};

export function LinkVendotekTerminalForm({
  machines,
}: {
  machines: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(linkVendotekTerminalAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="link-machineId">Аппарат</Label>
        <Select name="machineId" required>
          <SelectTrigger id="link-machineId" className="sm:w-52">
            <SelectValue placeholder="Выберите аппарат" />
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
        <Label htmlFor="link-externalId">Terminal ID (из TMS)</Label>
        <Input id="link-externalId" name="externalId" placeholder="напр. VP487017" className="w-40" required />
      </div>

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Привязка…" : "Привязать"}
      </Button>

      {state.error && <p className="text-sm text-destructive sm:basis-full">{state.error}</p>}
      {state.success && <p className="text-sm text-success sm:basis-full">{state.success}</p>}
    </form>
  );
}
