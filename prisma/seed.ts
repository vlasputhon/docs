/**
 * Seed-скрипт demo-данных «Сухой туман».
 * Создаёт 5 автоматов, 20+ ёмкостей, 300+ транзакций Vendotek (mock),
 * контроллеры и датчики, и проводит их через реальные сервисы приложения
 * (IoTService, VendotekService, MachineService), а не просто вставляет
 * готовые статусы — так демонстрационные данные проходят тот же путь,
 * что и в реальной работе системы (MASTER PROMPT §91-92).
 */
import { prisma } from "../lib/db/prisma";
import { hashPassword } from "../lib/auth/password";
import {
  createController,
  recordHeartbeat,
  recordSensorReadings,
  checkOfflineControllers,
} from "../lib/iot/service";
import { syncVendotek } from "../lib/vendotek/service";
import { recomputeMachineStatus } from "../lib/machines/service";
import { setSetting } from "../lib/settings/service";
import { MOCK_TERMINAL_IDS } from "../lib/vendotek/mock-data";

const MACHINES = [
  { name: "Автомат №1", location: "ул. Вокзальная, 12", serialNumber: "DF-0001" },
  { name: "Автомат №2", location: "пр. Ленина, 45", serialNumber: "DF-0002" },
  { name: "Автомат №3", location: "ул. Гагарина, 8", serialNumber: "DF-0003" },
  { name: "Автомат №4", location: "ТЦ «Галерея», 1 этаж", serialNumber: "DF-0004" },
  { name: "Автомат №5", location: "ул. Советская, 21", serialNumber: "DF-0005" },
];

const LIQUIDS = [
  { name: "Классика", description: "Базовый нейтральный аромат" },
  { name: "Цитрус", description: "Свежий цитрусовый аромат" },
  { name: "Premium", description: "Премиальная композиция" },
  { name: "Ваниль", description: "Тёплый ванильный аромат" },
  { name: "Лаванда", description: "Успокаивающий аромат лаванды" },
];

async function main() {
  console.log("→ Очистка базы данных...");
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

  console.log("→ Пользователь-владелец...");
  await prisma.user.create({
    data: {
      email: "owner@dryfog.local",
      passwordHash: await hashPassword("dryfog2026"),
      name: "Владелец",
      role: "OWNER",
    },
  });

  console.log("→ Системные настройки...");
  await setSetting("sensorDebounceMs", "5000");
  await setSetting("controllerOfflineThresholdMs", "600000");

  console.log("→ Жидкости...");
  const liquids = await Promise.all(LIQUIDS.map((l) => prisma.liquid.create({ data: l })));

  console.log("→ Автоматы и терминалы Vendotek...");
  const machines = [];
  for (let i = 0; i < MACHINES.length; i++) {
    const machine = await prisma.machine.create({ data: MACHINES[i] });
    await prisma.vendotekTerminal.create({
      data: {
        externalId: MOCK_TERMINAL_IDS[i],
        serialNumber: `SN-${100000 + i}`,
        machineId: machine.id,
        status: "UNKNOWN",
      },
    });
    machines.push(machine);
  }

  console.log("→ Контроллеры...");
  const controllerSecrets: { deviceId: string; secret: string; machineId: string }[] = [];
  for (let i = 0; i < machines.length; i++) {
    const deviceId = `CTRL-00${i + 1}`;
    const { secret } = await createController({
      name: `Контроллер ${deviceId}`,
      deviceId,
      machineId: machines[i].id,
    });
    controllerSecrets.push({ deviceId, secret, machineId: machines[i].id });
  }

  console.log("→ Ёмкости и датчики...");
  const backdated = new Date(Date.now() - 24 * 60 * 60 * 1000);
  let sensorSeq = 0;
  const containerBySlot: { machineIndex: number; containerId: string; sensorId: string }[] = [];

  for (let m = 0; m < machines.length; m++) {
    const containersPerMachine = 4 + (m % 2); // 4 или 5 ёмкостей на автомат → 22 всего
    for (let c = 0; c < containersPerMachine; c++) {
      const liquid = liquids[(m + c) % liquids.length];
      const container = await prisma.container.create({
        data: {
          machineId: machines[m].id,
          name: `Ёмкость №${c + 1}`,
          liquidId: liquid.id,
          threshold: 20,
          status: "UNKNOWN",
        },
      });

      sensorSeq += 1;
      const externalId = `SENSOR-${String(sensorSeq).padStart(3, "0")}`;
      const sensor = await prisma.sensor.create({
        data: {
          controllerId: (
            await prisma.controller.findUniqueOrThrow({
              where: { deviceId: controllerSecrets[m].deviceId },
            })
          ).id,
          containerId: container.id,
          name: `Датчик ${externalId}`,
          externalId,
          type: "XKC_Y25",
          state: "UNKNOWN",
          updatedAt: backdated,
        },
      });

      containerBySlot.push({
        machineIndex: m,
        containerId: container.id,
        sensorId: sensor.externalId,
      });
    }
  }

  console.log("→ Heartbeat контроллеров (кроме №4, чтобы продемонстрировать offline)...");
  for (let i = 0; i < controllerSecrets.length; i++) {
    if (i === 3) continue; // Автомат №4: контроллер не выходит на связь
    await recordHeartbeat({
      controllerId: controllerSecrets[i].deviceId,
      secret: controllerSecrets[i].secret,
      timestamp: new Date().toISOString(),
      firmwareVersion: "1.0.0-mock",
      status: "ok",
    });
  }

  console.log("→ Показания датчиков (все NORMAL, кроме «Ваниль» на Автомате №3)...");
  for (const slot of containerBySlot) {
    const container = await prisma.container.findUniqueOrThrow({
      where: { id: slot.containerId },
      include: { liquid: true },
    });
    const isLowDemo = slot.machineIndex === 2 && container.liquid?.name === "Ваниль";

    await recordSensorReadings({
      controllerId: controllerSecrets[slot.machineIndex].deviceId,
      secret: controllerSecrets[slot.machineIndex].secret,
      timestamp: new Date().toISOString(),
      sensors: [{ sensorId: slot.sensorId, state: isLowDemo ? "LOW_LEVEL" : "NORMAL" }],
    });
  }

  console.log("→ Проверка offline-контроллеров...");
  await checkOfflineControllers();

  console.log("→ Синхронизация Vendotek (300+ mock-транзакций за 30 дней)...");
  const syncResult = await syncVendotek(30);
  console.log(`   Новых транзакций: ${syncResult.newTransactions}`);

  console.log("→ Финальный пересчёт статусов автоматов...");
  for (const machine of machines) {
    await recomputeMachineStatus(machine.id);
  }

  const txCount = await prisma.transaction.count();
  const containerCount = await prisma.container.count();

  console.log("\n✅ Seed завершён:");
  console.log(`   Автоматов: ${machines.length}`);
  console.log(`   Ёмкостей: ${containerCount}`);
  console.log(`   Транзакций: ${txCount}`);
  console.log("\n   Демо-вход: owner@dryfog.local / dryfog2026");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
