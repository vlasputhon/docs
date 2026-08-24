import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { checkOfflineControllers } from "@/lib/iot/service";
import { setSetting } from "@/lib/settings/service";
import { resetDb, createTestMachine } from "./helpers/db";

describe("Controller offline detection (MASTER PROMPT §51)", () => {
  beforeEach(async () => {
    await resetDb();
    await setSetting("controllerOfflineThresholdMs", "600000"); // 10 минут
  });
  afterAll(resetDb);

  it("помечает контроллер OFFLINE, если heartbeat не приходил дольше порога", async () => {
    const machine = await createTestMachine();
    const controller = await prisma.controller.create({
      data: {
        name: "Старый",
        deviceId: `OLD-${Date.now()}`,
        authTokenHash: "x",
        machineId: machine.id,
        status: "ONLINE",
        lastSeenAt: new Date(Date.now() - 20 * 60 * 1000),
      },
    });

    const result = await checkOfflineControllers();
    expect(result.offlined).toBe(1);

    const updated = await prisma.controller.findUniqueOrThrow({ where: { id: controller.id } });
    expect(updated.status).toBe("OFFLINE");

    const notifications = await prisma.notification.findMany({
      where: { type: "CONTROLLER_OFFLINE" },
    });
    expect(notifications).toHaveLength(1);
  });

  it("не трогает контроллер с недавним heartbeat", async () => {
    const machine = await createTestMachine();
    const controller = await prisma.controller.create({
      data: {
        name: "Свежий",
        deviceId: `NEW-${Date.now()}`,
        authTokenHash: "x",
        machineId: machine.id,
        status: "ONLINE",
        lastSeenAt: new Date(),
      },
    });

    await checkOfflineControllers();

    const updated = await prisma.controller.findUniqueOrThrow({ where: { id: controller.id } });
    expect(updated.status).toBe("ONLINE");
  });
});
