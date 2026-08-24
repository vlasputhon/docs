import "server-only";
import { prisma } from "@/lib/db/prisma";
import { createNotification } from "@/lib/notifications/service";
import { recomputeMachineStatus } from "@/lib/machines/service";
import { applySensorStateToContainer } from "@/lib/liquids/service";
import type { SensorState } from "@prisma/client";

/**
 * Инструменты /dev-симулятора (MASTER PROMPT §53, §78). Доступны только при
 * DEMO_MODE=true и вне production — проверка также дублируется на уровне
 * страницы app/(dashboard)/dev/page.tsx.
 */
function assertDemoMode() {
  if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE === "false") {
    throw new Error("Dev-симулятор недоступен: не DEMO_MODE");
  }
}

const PAYMENT_METHODS = ["CARD", "SBP", "CASH", "OTHER"] as const;

export async function simulateSale(machineId: string) {
  assertDemoMode();
  const amount = (150 + Math.floor(Math.random() * 8) * 50) * 100;
  const paymentMethod = PAYMENT_METHODS[Math.floor(Math.random() * PAYMENT_METHODS.length)];

  return prisma.transaction.create({
    data: {
      externalId: `DEV-SALE-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      machineId,
      amount,
      currency: "RUB",
      paymentMethod,
      status: "SUCCESS",
      occurredAt: new Date(),
      rawPayload: { source: "dev-simulator" },
    },
  });
}

export async function simulateSensorState(sensorId: string, state: SensorState) {
  assertDemoMode();
  const sensor = await prisma.sensor.findUniqueOrThrow({ where: { id: sensorId } });

  await prisma.sensorReading.create({ data: { sensorId: sensor.id, state } });
  await prisma.sensor.update({ where: { id: sensor.id }, data: { state, lastSeenAt: new Date() } });

  if (sensor.containerId) {
    await applySensorStateToContainer(sensor.containerId, state);
  }
}

export async function simulateControllerOffline(controllerId: string) {
  assertDemoMode();
  const controller = await prisma.controller.findUniqueOrThrow({ where: { id: controllerId } });
  if (controller.status === "OFFLINE") return;

  await prisma.controller.update({ where: { id: controller.id }, data: { status: "OFFLINE" } });
  await createNotification({
    type: "CONTROLLER_OFFLINE",
    controllerId: controller.id,
    machineId: controller.machineId ?? undefined,
    title: "🔴 КОНТРОЛЛЕР НЕ НА СВЯЗИ (симуляция)",
    message: `Контроллер «${controller.name}» переведён в offline из dev-симулятора.`,
  });
  if (controller.machineId) await recomputeMachineStatus(controller.machineId);
}

export async function simulateControllerOnline(controllerId: string) {
  assertDemoMode();
  const controller = await prisma.controller.findUniqueOrThrow({ where: { id: controllerId } });
  const wasOffline = controller.status === "OFFLINE";

  await prisma.controller.update({
    where: { id: controller.id },
    data: { status: "ONLINE", lastSeenAt: new Date() },
  });

  if (wasOffline) {
    await createNotification({
      type: "CONTROLLER_RECOVERED",
      controllerId: controller.id,
      machineId: controller.machineId ?? undefined,
      title: "✅ КОНТРОЛЛЕР НА СВЯЗИ (симуляция)",
      message: `Контроллер «${controller.name}» снова на связи (dev-симулятор).`,
    });
  }
  if (controller.machineId) await recomputeMachineStatus(controller.machineId);
}

export async function simulateEvent(machineId: string, message: string) {
  assertDemoMode();
  await prisma.machineEvent.create({
    data: { machineId, type: "DEV_SIMULATED", message },
  });
}
