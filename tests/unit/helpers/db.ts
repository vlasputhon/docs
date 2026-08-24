import { prisma } from "@/lib/db/prisma";

export async function resetDb() {
  await prisma.notification.deleteMany();
  await prisma.machineEvent.deleteMany();
  await prisma.sensorReading.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.sensor.deleteMany();
  await prisma.container.deleteMany();
  await prisma.controller.deleteMany();
  await prisma.vendotekTerminal.deleteMany();
  await prisma.machine.deleteMany();
  await prisma.liquid.deleteMany();
  await prisma.telegramAccount.deleteMany();
  await prisma.integrationLog.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.user.deleteMany();
}

export async function createTestMachine(name = "Тестовый автомат") {
  return prisma.machine.create({
    data: { name, location: "Тестовый адрес", status: "UNKNOWN", lifecycle: "ACTIVE" },
  });
}
