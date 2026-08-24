import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { applySensorStateToContainer } from "@/lib/liquids/service";
import { resetDb, createTestMachine } from "./helpers/db";

async function setupContainer() {
  const machine = await createTestMachine();
  const liquid = await prisma.liquid.create({ data: { name: "Ваниль" } });
  const controller = await prisma.controller.create({
    data: { name: "C1", deviceId: `DEV-${Date.now()}`, authTokenHash: "x", machineId: machine.id },
  });
  const container = await prisma.container.create({
    data: { machineId: machine.id, name: "Ёмкость №1", liquidId: liquid.id, status: "NORMAL" },
  });
  await prisma.sensor.create({
    data: {
      controllerId: controller.id,
      containerId: container.id,
      name: "S1",
      externalId: `SENS-${Date.now()}`,
      state: "NORMAL",
    },
  });
  return { machine, container };
}

describe("Состояние ёмкости: NORMAL ↔ LOW_LEVEL (MASTER PROMPT §44-46)", () => {
  beforeEach(resetDb);
  afterAll(resetDb);

  it("NORMAL → LOW_LEVEL создаёт ровно одно уведомление LOW_LIQUID", async () => {
    const { container } = await setupContainer();

    const changed = await applySensorStateToContainer(container.id, "LOW_LEVEL");
    expect(changed).toBe(true);

    const notifications = await prisma.notification.findMany({ where: { type: "LOW_LIQUID" } });
    expect(notifications).toHaveLength(1);

    const updated = await prisma.container.findUniqueOrThrow({ where: { id: container.id } });
    expect(updated.status).toBe("LOW_LEVEL");
  });

  it("повторный LOW_LEVEL → LOW_LEVEL не создаёт повторного уведомления (без спама)", async () => {
    const { container } = await setupContainer();

    await applySensorStateToContainer(container.id, "LOW_LEVEL");
    const changedAgain = await applySensorStateToContainer(container.id, "LOW_LEVEL");

    expect(changedAgain).toBe(false);
    const notifications = await prisma.notification.findMany({ where: { type: "LOW_LIQUID" } });
    expect(notifications).toHaveLength(1);
  });

  it("LOW_LEVEL → NORMAL создаёт уведомление о восстановлении", async () => {
    const { container } = await setupContainer();

    await applySensorStateToContainer(container.id, "LOW_LEVEL");
    await applySensorStateToContainer(container.id, "NORMAL");

    const recovered = await prisma.notification.findMany({ where: { type: "LIQUID_RECOVERED" } });
    expect(recovered).toHaveLength(1);

    const updated = await prisma.container.findUniqueOrThrow({ where: { id: container.id } });
    expect(updated.status).toBe("NORMAL");
  });
});
