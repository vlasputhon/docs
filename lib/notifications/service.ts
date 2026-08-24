import { prisma } from "@/lib/db/prisma";
import { broadcastToOwner } from "@/lib/telegram/service";
import type { NotificationType } from "@prisma/client";

export interface CreateNotificationInput {
  type: NotificationType;
  title: string;
  message: string;
  machineId?: string;
  containerId?: string;
  controllerId?: string;
}

const TOGGLE_FIELD: Partial<Record<NotificationType, keyof PrismaTelegramTogglePick>> = {
  LOW_LIQUID: "notifyLowLiquid",
  LIQUID_RECOVERED: "notifyLowLiquid",
  MACHINE_STATUS_CHANGED: "notifyStatusChange",
  MACHINE_ERROR: "notifyMachineError",
  CONTROLLER_OFFLINE: "notifyControllerOffline",
  CONTROLLER_RECOVERED: "notifyControllerOffline",
};

type PrismaTelegramTogglePick = {
  notifyLowLiquid: boolean;
  notifyMachineError: boolean;
  notifyStatusChange: boolean;
  notifyControllerOffline: boolean;
};

/**
 * Создаёт уведомление и (если включено в настройках) отправляет его в
 * Telegram. Дедупликация конкретных типов (LOW_LIQUID и т.д.) обеспечивается
 * на уровне вызывающего кода — state machine хранится в статусе сущности
 * (Container.status, Machine.status, Controller.status), поэтому повторные
 * одинаковые переходы просто не происходят (MASTER PROMPT §46).
 */
export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      type: input.type,
      title: input.title,
      message: input.message,
      machineId: input.machineId,
      containerId: input.containerId,
      controllerId: input.controllerId,
    },
  });

  const accounts = await prisma.telegramAccount.findMany();
  const toggleField = TOGGLE_FIELD[input.type];
  const shouldSend = accounts.some((a) => (toggleField ? a[toggleField] : true));

  if (!shouldSend || accounts.length === 0) {
    return notification;
  }

  const text = `${input.title}\n\n${input.message}`;
  const results = await broadcastToOwner(text);
  const success = results.find((r) => r.ok);

  await prisma.notification.update({
    where: { id: notification.id },
    data: {
      telegramSent: Boolean(success),
      telegramMessageId: success?.telegramMessageId,
      telegramError: success ? null : results[0]?.error,
    },
  });

  return notification;
}

export async function listNotifications(limit = 50) {
  return prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { machine: true },
  });
}
