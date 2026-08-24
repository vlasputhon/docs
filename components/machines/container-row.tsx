"use client";

import { useState, useTransition } from "react";
import {
  updateContainerAction,
  deleteContainerAction,
} from "@/app/(dashboard)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pencil, Trash2, X } from "lucide-react";
import { RefillContainerForm } from "./refill-container-form";
import { liquidStatusDot, liquidStatusLabel } from "@/components/liquids/liquid-status";
import { formatDateTimeRu } from "@/lib/time";
import type { ContainerStatus } from "@prisma/client";

export interface ContainerRowData {
  id: string;
  machineId: string;
  name: string;
  position: number | null;
  status: ContainerStatus;
  active: boolean;
  lastRefilledAt: Date | null;
  liquidId: string | null;
  liquidName: string | null;
  manufacturer: string | null;
}

export function ContainerRow({
  container,
  liquids,
}: {
  container: ContainerRowData;
  liquids: { id: string; name: string }[];
}) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await updateContainerAction(container.id, container.machineId, formData);
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setEditing(false);
      }
    });
  }

  function onDelete() {
    const confirmed = window.confirm(
      `Удалить ёмкость «${container.name}»? Датчик (если привязан) просто отвяжется, история заправок сохранится.`,
    );
    if (!confirmed) return;
    startTransition(() => deleteContainerAction(container.id, container.machineId));
  }

  if (editing) {
    return (
      <li className="flex flex-col gap-2 py-2.5 text-sm">
        <form onSubmit={onSave} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor={`position-${container.id}`} className="text-xs">
                № слота
              </Label>
              <Input
                id={`position-${container.id}`}
                name="position"
                type="number"
                min={1}
                defaultValue={container.position ?? undefined}
                className="w-16"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`name-${container.id}`} className="text-xs">
                Название
              </Label>
              <Input
                id={`name-${container.id}`}
                name="name"
                defaultValue={container.name}
                required
                className="w-32"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`liquid-${container.id}`} className="text-xs">
                Аромат
              </Label>
              <Select name="liquidId" defaultValue={container.liquidId ?? undefined}>
                <SelectTrigger id={`liquid-${container.id}`} className="w-36">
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
            <div className="flex flex-col gap-1">
              <Label className="text-xs">Активна</Label>
              <Switch name="active" defaultChecked={container.active} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Сохранение…" : "Сохранить"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
              <X className="size-4" />
              Отмена
            </Button>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-1.5 py-2.5 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 truncate font-medium">
          <span className="text-xs text-muted-foreground">№{container.position ?? "—"}</span>
          <span aria-hidden="true">{liquidStatusDot(container.status)}</span>
          {container.liquidName ?? container.name}
          {!container.active && <span className="text-xs text-muted-foreground">(отключена)</span>}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <span className="text-xs text-muted-foreground">{liquidStatusLabel(container.status)}</span>
          <Button type="button" variant="ghost" size="icon" className="size-7" onClick={() => setEditing(true)}>
            <Pencil className="size-3.5" />
            <span className="sr-only">Изменить</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-destructive"
            disabled={pending}
            onClick={onDelete}
          >
            <Trash2 className="size-3.5" />
            <span className="sr-only">Удалить</span>
          </Button>
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {container.manufacturer ? `Производитель: ${container.manufacturer}` : "Производитель не указан"}
          {" · "}
          {container.lastRefilledAt
            ? `Заправлено: ${formatDateTimeRu(container.lastRefilledAt)}`
            : "Ещё не заправлялась"}
        </span>
      </div>
      <RefillContainerForm containerId={container.id} />
    </li>
  );
}
