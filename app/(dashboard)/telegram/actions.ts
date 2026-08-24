"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { telegramSettingsSchema } from "@/lib/validation/telegram";
import { sendTelegramMessage } from "@/lib/telegram/service";
import { sendDailyReport } from "@/lib/telegram/reports";

export interface TelegramActionState {
  error?: string;
  success?: string;
}

export async function updateTelegramSettingsAction(
  _prevState: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const account = await prisma.telegramAccount.findFirst();
  if (!account) {
    return { error: "Telegram-аккаунт не привязан. Отправьте /start боту." };
  }

  const parsed = telegramSettingsSchema.safeParse({
    notifyLowLiquid: formData.get("notifyLowLiquid") === "on",
    notifyMachineError: formData.get("notifyMachineError") === "on",
    notifyStatusChange: formData.get("notifyStatusChange") === "on",
    notifyControllerOffline: formData.get("notifyControllerOffline") === "on",
    dailyReportEnabled: formData.get("dailyReportEnabled") === "on",
    dailyReportTime: formData.get("dailyReportTime"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  await prisma.telegramAccount.update({ where: { id: account.id }, data: parsed.data });
  revalidatePath("/telegram");
  return { success: "Настройки сохранены" };
}

export async function sendTestMessageAction(): Promise<TelegramActionState> {
  const account = await prisma.telegramAccount.findFirst();
  if (!account) {
    return { error: "Telegram-аккаунт не привязан. Отправьте /start боту." };
  }
  const result = await sendTelegramMessage(
    account.chatId,
    "✅ Тестовое сообщение от «Сухой туман»",
  );
  revalidatePath("/telegram");
  return result.ok ? { success: "Сообщение отправлено" } : { error: result.error };
}

export async function sendDailyReportNowAction(): Promise<TelegramActionState> {
  const results = await sendDailyReport();
  revalidatePath("/telegram");
  if (results.length === 0) return { error: "Telegram-аккаунт не привязан" };
  return results.every((r) => r.ok)
    ? { success: "Отчёт отправлен" }
    : { error: "Не удалось отправить отчёт" };
}
