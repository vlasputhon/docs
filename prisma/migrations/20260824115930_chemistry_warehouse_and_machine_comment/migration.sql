-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('RECEIVED', 'REFILL');

-- AlterTable
ALTER TABLE "containers" ADD COLUMN     "lastRefilledAt" TIMESTAMP(3),
ADD COLUMN     "position" INTEGER;

-- AlterTable
ALTER TABLE "liquids" ADD COLUMN     "manufacturer" TEXT,
ADD COLUMN     "pricePerLiterKopecks" INTEGER;

-- AlterTable
ALTER TABLE "machines" ADD COLUMN     "comment" TEXT;

-- CreateTable
CREATE TABLE "liquid_stocks" (
    "id" TEXT NOT NULL,
    "liquidId" TEXT NOT NULL,
    "quantityMl" INTEGER NOT NULL DEFAULT 0,
    "lowStockThresholdMl" INTEGER NOT NULL DEFAULT 5000,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "liquid_stocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" TEXT NOT NULL,
    "liquidStockId" TEXT NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "quantityMl" INTEGER NOT NULL,
    "pricePerLiterKopecks" INTEGER,
    "containerId" TEXT,
    "machineId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "liquid_stocks_liquidId_key" ON "liquid_stocks"("liquidId");

-- CreateIndex
CREATE INDEX "stock_movements_liquidStockId_createdAt_idx" ON "stock_movements"("liquidStockId", "createdAt");

-- AddForeignKey
ALTER TABLE "liquid_stocks" ADD CONSTRAINT "liquid_stocks_liquidId_fkey" FOREIGN KEY ("liquidId") REFERENCES "liquids"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_liquidStockId_fkey" FOREIGN KEY ("liquidStockId") REFERENCES "liquid_stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_containerId_fkey" FOREIGN KEY ("containerId") REFERENCES "containers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
