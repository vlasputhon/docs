import { prisma } from "@/lib/db/prisma";
import { PublicApiError } from "@/lib/api/response";

/**
 * Склад химии: остаток каждого продукта (аромат + производитель) в
 * миллилитрах (целое число, не float — см. lib/money.ts для того же приёма
 * с деньгами). Два движения: RECEIVED (пришла закупленная партия) и REFILL
 * (списание на заправку конкретной ёмкости конкретного автомата).
 */

export const ML_PER_LITER = 1000;

export function litersToMl(liters: number): number {
  return Math.round(liters * ML_PER_LITER);
}

export function mlToLiters(ml: number): number {
  return ml / ML_PER_LITER;
}

export async function getOrCreateStock(liquidId: string) {
  const existing = await prisma.liquidStock.findUnique({ where: { liquidId } });
  if (existing) return existing;
  return prisma.liquidStock.create({ data: { liquidId, quantityMl: 0 } });
}

export async function listStock() {
  const liquids = await prisma.liquid.findMany({
    orderBy: { name: "asc" },
    include: { stock: true },
  });

  return liquids.map((liquid) => ({
    liquid,
    quantityMl: liquid.stock?.quantityMl ?? 0,
    lowStockThresholdMl: liquid.stock?.lowStockThresholdMl ?? 5000,
    low: (liquid.stock?.quantityMl ?? 0) < (liquid.stock?.lowStockThresholdMl ?? 5000),
  }));
}

export interface ReceiveStockInput {
  liquidId: string;
  quantityMl: number;
  pricePerLiterKopecks?: number;
  note?: string;
}

/** Оприходовать закупленную партию химии — увеличивает остаток на складе. */
export async function receiveStock(input: ReceiveStockInput) {
  if (input.quantityMl <= 0) {
    throw new PublicApiError("Количество должно быть больше нуля");
  }

  const stock = await getOrCreateStock(input.liquidId);

  const [updated] = await prisma.$transaction([
    prisma.liquidStock.update({
      where: { id: stock.id },
      data: { quantityMl: { increment: input.quantityMl } },
    }),
    prisma.stockMovement.create({
      data: {
        liquidStockId: stock.id,
        type: "RECEIVED",
        quantityMl: input.quantityMl,
        pricePerLiterKopecks: input.pricePerLiterKopecks,
        note: input.note,
      },
    }),
  ]);

  if (input.pricePerLiterKopecks != null) {
    await prisma.liquid.update({
      where: { id: input.liquidId },
      data: { pricePerLiterKopecks: input.pricePerLiterKopecks },
    });
  }

  return updated;
}

export interface RefillContainerInput {
  containerId: string;
  quantityMl: number;
  note?: string;
}

/**
 * Заправить ёмкость из склада: списывает остаток, помечает ёмкость этим
 * ароматом и обновляет дату последней заправки. Отклоняется, если на складе
 * недостаточно химии выбранного аромата.
 */
export async function refillContainer(input: RefillContainerInput) {
  if (input.quantityMl <= 0) {
    throw new PublicApiError("Количество должно быть больше нуля");
  }

  const container = await prisma.container.findUnique({ where: { id: input.containerId } });
  if (!container) throw new PublicApiError("Ёмкость не найдена", 404);
  if (!container.liquidId) {
    throw new PublicApiError("У ёмкости не выбран аромат — сначала укажите, чем она заправляется");
  }

  const stock = await getOrCreateStock(container.liquidId);
  if (stock.quantityMl < input.quantityMl) {
    throw new PublicApiError(
      `Недостаточно химии на складе: остаток ${mlToLiters(stock.quantityMl)} л, нужно ${mlToLiters(input.quantityMl)} л`,
    );
  }

  const [, , updatedContainer] = await prisma.$transaction([
    prisma.liquidStock.update({
      where: { id: stock.id },
      data: { quantityMl: { decrement: input.quantityMl } },
    }),
    prisma.stockMovement.create({
      data: {
        liquidStockId: stock.id,
        type: "REFILL",
        quantityMl: input.quantityMl,
        containerId: container.id,
        machineId: container.machineId,
        note: input.note,
      },
    }),
    prisma.container.update({
      where: { id: container.id },
      data: { lastRefilledAt: new Date() },
    }),
  ]);

  return updatedContainer;
}

export async function listMovements(liquidId?: string, limit = 30) {
  return prisma.stockMovement.findMany({
    where: liquidId ? { liquidStock: { liquidId } } : undefined,
    include: { liquidStock: { include: { liquid: true } }, container: { include: { machine: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
