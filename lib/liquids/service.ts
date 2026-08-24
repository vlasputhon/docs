import { prisma } from "@/lib/db/prisma";
import { createNotification } from "@/lib/notifications/service";
import { recomputeMachineStatus } from "@/lib/machines/service";
import type { ContainerStatus, SensorState } from "@prisma/client";

export async function listLiquids() {
  return prisma.liquid.findMany({ orderBy: { name: "asc" }, include: { stock: true } });
}

export interface CreateLiquidInput {
  name: string;
  description?: string;
  manufacturer?: string;
  pricePerLiterKopecks?: number;
}

export async function createLiquid(input: CreateLiquidInput) {
  return prisma.liquid.create({
    data: {
      name: input.name,
      description: input.description,
      manufacturer: input.manufacturer,
      pricePerLiterKopecks: input.pricePerLiterKopecks,
    },
  });
}

export interface UpdateLiquidInput {
  name?: string;
  description?: string;
  manufacturer?: string;
  pricePerLiterKopecks?: number;
  active?: boolean;
}

export async function updateLiquid(id: string, input: UpdateLiquidInput) {
  return prisma.liquid.update({ where: { id }, data: input });
}

export async function listContainers(machineId?: string) {
  return prisma.container.findMany({
    where: machineId ? { machineId } : undefined,
    include: { liquid: true, sensor: true, machine: true },
    orderBy: [{ machineId: "asc" }, { position: "asc" }, { name: "asc" }],
  });
}

export interface CreateContainerInput {
  machineId: string;
  name: string;
  liquidId?: string;
  threshold?: number;
  position?: number;
}

export async function createContainer(input: CreateContainerInput) {
  const position = input.position ?? (await nextPosition(input.machineId));

  return prisma.container.create({
    data: {
      machineId: input.machineId,
      name: input.name,
      liquidId: input.liquidId,
      threshold: input.threshold ?? 20,
      position,
      status: "UNKNOWN",
    },
  });
}

async function nextPosition(machineId: string): Promise<number> {
  const count = await prisma.container.count({ where: { machineId } });
  return count + 1;
}

export interface UpdateContainerInput {
  name?: string;
  liquidId?: string | null;
  threshold?: number;
  active?: boolean;
  position?: number;
}

export async function updateContainer(id: string, input: UpdateContainerInput) {
  return prisma.container.update({ where: { id }, data: input });
}

/**
 * Удаляет ёмкость. Датчик (если был привязан) не удаляется — просто
 * отвязывается (onDelete: SetNull), история движений склада сохраняется.
 */
export async function deleteContainer(id: string) {
  return prisma.container.delete({ where: { id } });
}

const SENSOR_TO_CONTAINER_STATUS: Record<SensorState, ContainerStatus> = {
  NORMAL: "NORMAL",
  LOW_LEVEL: "LOW_LEVEL",
  UNKNOWN: "UNKNOWN",
};

/**
 * Применяет новое состояние датчика к связанной ёмкости и, если произошёл
 * значимый переход NORMAL↔LOW_LEVEL, отправляет уведомление один раз на
 * переход (state machine, MASTER PROMPT §44-46). Возвращает true, если
 * статус ёмкости изменился.
 */
export async function applySensorStateToContainer(
  containerId: string,
  sensorState: SensorState,
): Promise<boolean> {
  const container = await prisma.container.findUnique({
    where: { id: containerId },
    include: { machine: true, liquid: true },
  });
  if (!container) return false;

  const newStatus = SENSOR_TO_CONTAINER_STATUS[sensorState];
  if (newStatus === container.status) return false;

  const previousStatus = container.status;

  await prisma.container.update({ where: { id: containerId }, data: { status: newStatus } });

  const liquidName = container.liquid?.name ?? container.name;

  if (newStatus === "LOW_LEVEL" && previousStatus !== "LOW_LEVEL") {
    await createNotification({
      type: "LOW_LIQUID",
      machineId: container.machineId,
      containerId: container.id,
      title: "⚠️ НИЗКИЙ УРОВЕНЬ",
      message: `Автомат: ${container.machine.name}\nЁмкость: ${container.name}\nАромат: ${liquidName}\n\nУровень ниже контрольного значения.\nТребуется пополнение.`,
    });
  } else if (previousStatus === "LOW_LEVEL" && newStatus === "NORMAL") {
    await createNotification({
      type: "LIQUID_RECOVERED",
      machineId: container.machineId,
      containerId: container.id,
      title: "✅ УРОВЕНЬ ВОССТАНОВЛЕН",
      message: `Автомат: ${container.machine.name}\nАромат: ${liquidName}\n\nУровень снова выше контрольного значения.`,
    });
  }

  await recomputeMachineStatus(container.machineId);

  return true;
}
