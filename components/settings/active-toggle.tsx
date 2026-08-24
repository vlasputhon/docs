"use client";

import { useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import {
  toggleLiquidActiveAction,
  toggleContainerActiveAction,
} from "@/app/(dashboard)/settings/actions";

export function ActiveToggle({
  id,
  active,
  kind,
}: {
  id: string;
  active: boolean;
  kind: "liquid" | "container";
}) {
  const [pending, startTransition] = useTransition();
  const action = kind === "liquid" ? toggleLiquidActiveAction : toggleContainerActiveAction;

  return (
    <Switch
      checked={active}
      disabled={pending}
      onCheckedChange={(v) => startTransition(() => action(id, v))}
      aria-label={active ? "Активна" : "Отключена"}
    />
  );
}
