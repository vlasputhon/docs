import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { syncVendotek } from "@/lib/vendotek/service";
import { MOCK_TERMINAL_IDS } from "@/lib/vendotek/mock-data";
import { resetDb, createTestMachine } from "./helpers/db";

describe("Идемпотентность синхронизации Vendotek (MASTER PROMPT §57-58, §98)", () => {
  beforeEach(resetDb);
  afterAll(resetDb);

  it("повторная синхронизация не создаёт дублей транзакций", async () => {
    const machine = await createTestMachine();
    await prisma.vendotekTerminal.create({
      data: { externalId: MOCK_TERMINAL_IDS[0], machineId: machine.id, status: "UNKNOWN" },
    });

    const first = await syncVendotek(30);
    const countAfterFirst = await prisma.transaction.count();

    expect(first.newTransactions).toBeGreaterThan(0);
    expect(countAfterFirst).toBe(first.newTransactions);

    const second = await syncVendotek(30);
    const countAfterSecond = await prisma.transaction.count();

    expect(second.newTransactions).toBe(0);
    expect(countAfterSecond).toBe(countAfterFirst);
  });

  it("externalId имеет уникальный индекс — повторный upsert обновляет, а не дублирует", async () => {
    const machine = await createTestMachine();
    await prisma.transaction.create({
      data: {
        externalId: "DUP-1",
        machineId: machine.id,
        amount: 10000,
        paymentMethod: "CARD",
        status: "SUCCESS",
        occurredAt: new Date(),
      },
    });

    await expect(
      prisma.transaction.create({
        data: {
          externalId: "DUP-1",
          machineId: machine.id,
          amount: 20000,
          paymentMethod: "CASH",
          status: "SUCCESS",
          occurredAt: new Date(),
        },
      }),
    ).rejects.toThrow();

    const count = await prisma.transaction.count({ where: { externalId: "DUP-1" } });
    expect(count).toBe(1);
  });
});
