import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import { createNotification } from "@/lib/notifications/service";
import { recomputeMachineStatus } from "@/lib/machines/service";
import { applySensorStateToContainer } from "@/lib/liquids/service";
import { getSettingNumber } from "@/lib/settings/service";
import { logIntegration } from "@/lib/logging/service";
import type { SensorState } from "@prisma/client";

export class IoTAuthError extends Error {}

/** Генерирует новый секрет контроллера. Секрет возвращается один раз, хранится только хэш. */
export function generateControllerSecret(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export async function createController(input: {
  name: string;
  deviceId: string;
  machineId?: string;
}) {
  const secret = generateControllerSecret();
  const authTokenHash = await bcrypt.hash(secret, 10);

  const controller = await prisma.controller.create({
    data: {
      name: input.name,
      deviceId: input.deviceId,
      machineId: input.machineId,
      authTokenHash,
      status: "UNKNOWN",
    },
  });

  return { controller, secret };
}

/** Ротация секрета контроллера (MASTER PROMPT §50). Старый секрет немедленно перестаёт работать. */
export async function rotateControllerSecret(controllerId: string) {
  const secret = generateControllerSecret();
  const authTokenHash = await bcrypt.hash(secret, 10);
  await prisma.controller.update({ where: { id: controllerId }, data: { authTokenHash } });
  return secret;
}

async function authenticateController(deviceId: string, secret: string) {
  const controller = await prisma.controller.findUnique({ where: { deviceId } });
  if (!controller) throw new IoTAuthError("Неизвестный контроллер");

  const valid = await bcrypt.compare(secret, controller.authTokenHash);
  if (!valid) throw new IoTAuthError("Неверный секрет контроллера");

  return controller;
}

export interface HeartbeatInput {
  controllerId: string;
  secret: string;
  timestamp: string;
  firmwareVersion?: string;
  status?: string;
}

export async function recordHeartbeat(input: HeartbeatInput) {
  const controller = await authenticateController(input.controllerId, input.secret);
  const wasOffline = controller.status === "OFFLINE";

  const updated = await prisma.controller.update({
    where: { id: controller.id },
    data: {
      lastSeenAt: new Date(),
      firmwareVersion: input.firmwareVersion ?? controller.firmwareVersion,
      status: "ONLINE",
    },
  });

  if (wasOffline) {
    await createNotification({
      type: "CONTROLLER_RECOVERED",
      controllerId: controller.id,
      machineId: controller.machineId ?? undefined,
      title: "✅ КОНТРОЛЛЕР НА СВЯЗИ",
      message: `Контроллер «${controller.name}» снова на связи.`,
    });
  }

  if (updated.machineId) {
    await recomputeMachineStatus(updated.machineId);
  }

  await logIntegration("IOT", "INFO", "Heartbeat принят", { controllerId: input.controllerId });

  return updated;
}

export interface SensorReadingInput {
  sensorId: string;
  state: SensorState;
}

export interface SensorBatchInput {
  controllerId: string;
  secret: string;
  timestamp: string;
  sensors: SensorReadingInput[];
}

export interface SensorBatchResult {
  processed: number;
  applied: number;
  ignored: number;
}

/**
 * Обрабатывает батч показаний датчиков от контроллера.
 * Debounce (sensorDebounceMs): если с последнего принятого изменения состояния
 * прошло меньше настроенного окна, новый (отличающийся) сигнал считается
 * дребезгом и не применяется к Container — но сырое показание всё равно
 * сохраняется в историю (SensorReading). Точное значение debounce
 * REQUIRES HARDWARE TEST на реальном XKC-Y25 + контроллере.
 */
export async function recordSensorReadings(input: SensorBatchInput): Promise<SensorBatchResult> {
  const controller = await authenticateController(input.controllerId, input.secret);
  const debounceMs = await getSettingNumber("sensorDebounceMs");

  const result: SensorBatchResult = { processed: 0, applied: 0, ignored: 0 };

  for (const reading of input.sensors) {
    const sensor = await prisma.sensor.findFirst({
      where: { externalId: reading.sensorId, controllerId: controller.id },
    });
    if (!sensor) continue;

    result.processed += 1;

    await prisma.sensorReading.create({
      data: { sensorId: sensor.id, state: reading.state },
    });

    const msSinceLastChange = Date.now() - sensor.updatedAt.getTime();
    const isFlip = reading.state !== sensor.state;

    if (isFlip && msSinceLastChange < debounceMs) {
      result.ignored += 1;
      await prisma.sensor.update({ where: { id: sensor.id }, data: { lastSeenAt: new Date() } });
      continue;
    }

    if (isFlip) {
      await prisma.sensor.update({
        where: { id: sensor.id },
        data: { state: reading.state, lastSeenAt: new Date() },
      });
      if (sensor.containerId) {
        await applySensorStateToContainer(sensor.containerId, reading.state);
      }
      result.applied += 1;
    } else {
      await prisma.sensor.update({ where: { id: sensor.id }, data: { lastSeenAt: new Date() } });
    }
  }

  await logIntegration("IOT", "INFO", "Показания датчиков приняты", {
    controllerId: input.controllerId,
    ...result,
  });

  return result;
}

/** Помечает контроллеры, не выходившие на связь дольше порога, как OFFLINE. */
export async function checkOfflineControllers() {
  const thresholdMs = await getSettingNumber("controllerOfflineThresholdMs");
  const cutoff = new Date(Date.now() - thresholdMs);

  const stale = await prisma.controller.findMany({
    where: {
      status: { not: "OFFLINE" },
      OR: [{ lastSeenAt: { lt: cutoff } }, { lastSeenAt: null }],
    },
  });

  for (const controller of stale) {
    await prisma.controller.update({ where: { id: controller.id }, data: { status: "OFFLINE" } });

    await createNotification({
      type: "CONTROLLER_OFFLINE",
      controllerId: controller.id,
      machineId: controller.machineId ?? undefined,
      title: "🔴 КОНТРОЛЛЕР НЕ НА СВЯЗИ",
      message: `Контроллер «${controller.name}» не выходит на связь более ${Math.round(thresholdMs / 60000)} мин.`,
    });

    if (controller.machineId) {
      await recomputeMachineStatus(controller.machineId);
    }
  }

  return { offlined: stale.length };
}
