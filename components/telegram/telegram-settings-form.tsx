"use client";

import { useActionState } from "react";
import {
  updateTelegramSettingsAction,
  sendTestMessageAction,
  sendDailyReportNowAction,
  type TelegramActionState,
} from "@/app/(dashboard)/telegram/actions";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState, useTransition } from "react";

const initialState: TelegramActionState = {};

export interface TelegramAccountSettings {
  notifyLowLiquid: boolean;
  notifyMachineError: boolean;
  notifyStatusChange: boolean;
  notifyControllerOffline: boolean;
  dailyReportEnabled: boolean;
  dailyReportTime: string;
}

const TOGGLES: { key: keyof TelegramAccountSettings; label: string }[] = [
  { key: "notifyLowLiquid", label: "Низкий уровень жидкости" },
  { key: "notifyMachineError", label: "Ошибки автоматов" },
  { key: "notifyStatusChange", label: "Изменение статуса" },
  { key: "notifyControllerOffline", label: "Потеря связи с контроллером" },
];

export function TelegramSettingsForm({ settings }: { settings: TelegramAccountSettings }) {
  const [state, formAction, pending] = useActionState(updateTelegramSettingsAction, initialState);
  const [toggles, setToggles] = useState(settings);
  const [pendingAction, startTransition] = useTransition();
  const [actionMsg, setActionMsg] = useState<TelegramActionState>({});

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        {TOGGLES.map((t) => (
          <div key={t.key} className="flex items-center justify-between gap-3 py-1">
            <Label htmlFor={t.key} className="font-normal">
              {t.label}
            </Label>
            <Switch
              id={t.key}
              checked={toggles[t.key] as boolean}
              onCheckedChange={(v) => setToggles((s) => ({ ...s, [t.key]: v }))}
            />
            <input type="hidden" name={t.key} value={toggles[t.key] ? "on" : "off"} />
          </div>
        ))}
      </div>

      <div className="border-border flex items-center justify-between gap-3 border-t pt-4">
        <Label htmlFor="dailyReportEnabled" className="font-normal">
          Ежедневный отчёт
        </Label>
        <Switch
          id="dailyReportEnabled"
          checked={toggles.dailyReportEnabled}
          onCheckedChange={(v) => setToggles((s) => ({ ...s, dailyReportEnabled: v }))}
        />
        <input
          type="hidden"
          name="dailyReportEnabled"
          value={toggles.dailyReportEnabled ? "on" : "off"}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="dailyReportTime">Время отправки</Label>
        <Input
          id="dailyReportTime"
          name="dailyReportTime"
          type="time"
          value={toggles.dailyReportTime}
          onChange={(e) => setToggles((s) => ({ ...s, dailyReportTime: e.target.value }))}
          className="w-32"
        />
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      {state.success && <p className="text-success text-sm">{state.success}</p>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Сохранение…" : "Сохранить"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pendingAction}
          onClick={() => startTransition(async () => setActionMsg(await sendTestMessageAction()))}
        >
          Отправить тестовое сообщение
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pendingAction}
          onClick={() =>
            startTransition(async () => setActionMsg(await sendDailyReportNowAction()))
          }
        >
          Отправить отчёт сейчас
        </Button>
      </div>

      {actionMsg.error && <p className="text-destructive text-sm">{actionMsg.error}</p>}
      {actionMsg.success && <p className="text-success text-sm">{actionMsg.success}</p>}
    </form>
  );
}
