import { prisma } from "@/lib/db/prisma";
import { createNotification } from "@/lib/notifications/service";
import type { MachineStatus } from "@prisma/client";

export type MachineFilter = "all" | "ok" | "warning" | "error" | "unknown";

export async function listMachines(filter: MachineFilter = "all") {
  const where =
    filter === "all"
      ? { lifecycle: { not: "ARCHIVED" as const } }
      : { lifecycle: { not: "ARCHIVED" as const }, status: filter.toUpperCase() as MachineStatus };

  return prisma.machine.findMany({
    where,
    include: {
      vendotekTerminal: true,
      controller: true,
      containers: { include: { liquid: true, sensor: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function getMachineDetail(id: string) {
  return prisma.machine.findUnique({
    where: { id },
    include: {
      vendotekTerminal: true,
      controller: { include: { sensors: true } },
      containers: { include: { liquid: true, sensor: true } },
    },
  });
}

export interface CreateMachineInput {
  name: string;
  location: string;
  serialNumber?: string;
  comment?: string;
}

export async function createMachine(input: CreateMachineInput) {
  return prisma.machine.create({
    data: {
      name: input.name,
      location: input.location,
      serialNumber: input.serialNumber || undefined,
      comment: input.comment || undefined,
      status: "UNKNOWN",
      lifecycle: "ACTIVE",
    },
  });
}

export interface UpdateMachineInput {
  name?: string;
  location?: string;
  serialNumber?: string | null;
  comment?: string | null;
}

export async function updateMachine(id: string, input: UpdateMachineInput) {
  return prisma.machine.update({
    where: { id },
    data: input,
  });
}

/** Архивирует автомат. История транзакций и событий сохраняется (MASTER PROMPT §71, §77). */
export async function archiveMachine(id: string) {
  return prisma.machine.update({
    where: { id },
    data: { lifecycle: "ARCHIVED", archivedAt: new Date() },
  });
}

export async function restoreMachine(id: string) {
  return prisma.machine.update({
    where: { id },
    data: { lifecycle: "ACTIVE", archivedAt: null },
  });
}

/**
 * Безвозвратно удаляет автомат вместе со всей историей транзакций,
 * событий и уведомлений (каскадное удаление на уровне БД). В отличие от
 * архивирования (§71, §77), история НЕ сохраняется — используется только
 * когда автомат добавлен по ошибке или владелец осознанно хочет стереть
 * данные о нём.
 */
export async function deleteMachine(id: string) {
  return prisma.machine.delete({ where: { id } });
}

/**
 * Пересчитывает агрегированный статус автомата на основе состояния терминала
 * Vendotek, контроллера и ёмкостей. При изменении статуса создаёт событие и
 * уведомление (MASTER PROMPT §43-45).
 */
export async function recomputeMachineStatus(machineId: string): Promise<MachineStatus> {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId },
    include: { vendotekTerminal: true, controller: true, containers: true },
  });
  if (!machine) throw new Error(`Machine ${machineId} not found`);

  const newStatus = computeStatus(machine);

  if (newStatus === machine.status) {
    return newStatus;
  }

  await prisma.machine.update({ where: { id: machineId }, data: { status: newStatus } });

  await prisma.machineEvent.create({
    data: {
      machineId,
      type: "STATUS_CHANGED",
      message: `Статус изменён: ${machine.status} → ${newStatus}`,
      payload: { from: machine.status, to: newStatus },
    },
  });

  await createNotification({
    type: newStatus === "ERROR" ? "MACHINE_ERROR" : "MACHINE_STATUS_CHANGED",
    machineId,
    title: newStatus === "ERROR" ? "🔴 ОШИБКА АВТОМАТА" : "ℹ️ Статус автомата изменён",
    message: `Автомат «${machine.name}»: статус изменился на ${statusLabel(newStatus)}.`,
  });

  return newStatus;
}

function computeStatus(machine: {
  vendotekTerminal: { status: string } | null;
  controller: { status: string } | null;
  containers: { status: string }[];
}): MachineStatus {
  if (machine.vendotekTerminal?.status === "ERROR") return "ERROR";
  if (machine.vendotekTerminal?.status === "OFFLINE") return "ERROR";
  if (machine.controller?.status === "OFFLINE") return "WARNING";
  if (machine.containers.some((c) => c.status === "LOW_LEVEL")) return "WARNING";
  if (!machine.vendotekTerminal && !machine.controller) return "UNKNOWN";
  if (machine.vendotekTerminal?.status === "ONLINE") return "OK";
  return "UNKNOWN";
}

export function statusLabel(status: MachineStatus): string {
  switch (status) {
    case "OK":
      return "🟢 Работает";
    case "WARNING":
      return "🟡 Предупреждение";
    case "ERROR":
      return "🔴 Ошибка";
    default:
      return "⚪ Нет данных";
  }
}
