"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { deleteMachineAction } from "@/app/(dashboard)/automats/actions";

export function DeleteMachineButton({ machineId, machineName }: { machineId: string; machineName: string }) {
  const [pending, startTransition] = useTransition();

  function onClick() {
    const confirmed = window.confirm(
      `Удалить аппарат «${machineName}» безвозвратно?\n\nВся история продаж, событий и уведомлений по нему будет удалена и не подлежит восстановлению. Если нужно просто скрыть аппарат — используйте «Архивировать».`,
    );
    if (!confirmed) return;
    startTransition(() => deleteMachineAction(machineId));
  }

  return (
    <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onClick}>
      <Trash2 className="size-4" />
      {pending ? "Удаление…" : "Удалить"}
    </Button>
  );
}
