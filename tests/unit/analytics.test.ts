import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { getAnalyticsSummary } from "@/lib/analytics/service";
import { resetDb, createTestMachine } from "./helpers/db";

describe("AnalyticsService", () => {
  beforeEach(resetDb);
  afterAll(resetDb);

  it("считает выручку только по успешным транзакциям (MASTER PROMPT §20, §81)", async () => {
    const machine = await createTestMachine();
    const now = new Date();

    await prisma.transaction.createMany({
      data: [
        {
          externalId: "T-CASH-100",
          machineId: machine.id,
          amount: 10000, // 100 ₽ CASH
          paymentMethod: "CASH",
          status: "SUCCESS",
          occurredAt: now,
        },
        {
          externalId: "T-CARD-300",
          machineId: machine.id,
          amount: 30000, // 300 ₽ CARD
          paymentMethod: "CARD",
          status: "SUCCESS",
          occurredAt: now,
        },
        {
          externalId: "T-SBP-500",
          machineId: machine.id,
          amount: 50000, // 500 ₽ SBP
          paymentMethod: "SBP",
          status: "SUCCESS",
          occurredAt: now,
        },
        {
          externalId: "T-CANCELLED",
          machineId: machine.id,
          amount: 99999,
          paymentMethod: "CARD",
          status: "CANCELLED",
          occurredAt: now,
        },
        {
          externalId: "T-FAILED",
          machineId: machine.id,
          amount: 99999,
          paymentMethod: "CARD",
          status: "FAILED",
          occurredAt: now,
        },
      ],
    });

    const summary = await getAnalyticsSummary({ period: "today", machineId: machine.id });

    expect(summary.revenue).toBe(10000 + 30000 + 50000);
    expect(summary.salesCount).toBe(3);
    expect(summary.cashRevenue).toBe(10000);
    expect(summary.cardRevenue).toBe(30000);
    expect(summary.sbpRevenue).toBe(50000);
    expect(summary.averageCheck).toBe(Math.round((10000 + 30000 + 50000) / 3));
  });

  it("не показывает фиктивный процент сравнения, если предыдущий период пуст", async () => {
    const machine = await createTestMachine();
    await prisma.transaction.create({
      data: {
        externalId: "T-ONLY",
        machineId: machine.id,
        amount: 10000,
        paymentMethod: "CASH",
        status: "SUCCESS",
        occurredAt: new Date(),
      },
    });

    const summary = await getAnalyticsSummary({ period: "today", machineId: machine.id });
    expect(summary.comparison?.revenueChangePct).toBeNull();
  });
});
