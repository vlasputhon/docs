-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('OWNER', 'ADMIN', 'OPERATOR');

-- CreateEnum
CREATE TYPE "MachineStatus" AS ENUM ('OK', 'WARNING', 'ERROR', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "MachineLifecycle" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "TerminalStatus" AS ENUM ('ONLINE', 'OFFLINE', 'ERROR', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD', 'SBP', 'OTHER');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ContainerStatus" AS ENUM ('NORMAL', 'LOW_LEVEL', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ControllerStatus" AS ENUM ('ONLINE', 'OFFLINE', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "SensorType" AS ENUM ('XKC_Y25');

-- CreateEnum
CREATE TYPE "SensorState" AS ENUM ('NORMAL', 'LOW_LEVEL', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('LOW_LIQUID', 'LIQUID_RECOVERED', 'MACHINE_STATUS_CHANGED', 'MACHINE_ERROR', 'CONTROLLER_OFFLINE', 'CONTROLLER_RECOVERED');

-- CreateEnum
CREATE TYPE "IntegrationSource" AS ENUM ('VENDOTEK', 'TELEGRAM', 'IOT', 'AUTH', 'SYSTEM');

-- CreateEnum
CREATE TYPE "LogLevel" AS ENUM ('INFO', 'WARN', 'ERROR');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'OWNER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "machines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "serialNumber" TEXT,
    "status" "MachineStatus" NOT NULL DEFAULT 'UNKNOWN',
    "lifecycle" "MachineLifecycle" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "machines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendotek_terminals" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "serialNumber" TEXT,
    "machineId" TEXT NOT NULL,
    "status" "TerminalStatus" NOT NULL DEFAULT 'UNKNOWN',
    "lastSyncAt" TIMESTAMP(3),
    "lastSyncError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendotek_terminals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "vendotekTerminalId" TEXT,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'RUB',
    "paymentMethod" "PaymentMethod" NOT NULL,
    "status" "TransactionStatus" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "rawPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "liquids" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "liquids_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "containers" (
    "id" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "liquidId" TEXT,
    "threshold" INTEGER NOT NULL DEFAULT 20,
    "status" "ContainerStatus" NOT NULL DEFAULT 'UNKNOWN',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "containers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "controllers" (
    "id" TEXT NOT NULL,
    "machineId" TEXT,
    "name" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "authTokenHash" TEXT NOT NULL,
    "firmwareVersion" TEXT,
    "lastSeenAt" TIMESTAMP(3),
    "status" "ControllerStatus" NOT NULL DEFAULT 'UNKNOWN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "controllers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sensors" (
    "id" TEXT NOT NULL,
    "controllerId" TEXT NOT NULL,
    "containerId" TEXT,
    "name" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "type" "SensorType" NOT NULL DEFAULT 'XKC_Y25',
    "state" "SensorState" NOT NULL DEFAULT 'UNKNOWN',
    "lastSeenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sensors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sensor_readings" (
    "id" TEXT NOT NULL,
    "sensorId" TEXT NOT NULL,
    "state" "SensorState" NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sensor_readings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "machine_events" (
    "id" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "machine_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "machineId" TEXT,
    "containerId" TEXT,
    "controllerId" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "telegramSent" BOOLEAN NOT NULL DEFAULT false,
    "telegramMessageId" TEXT,
    "telegramError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_accounts" (
    "id" TEXT NOT NULL,
    "chatId" TEXT NOT NULL,
    "username" TEXT,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notifyLowLiquid" BOOLEAN NOT NULL DEFAULT true,
    "notifyMachineError" BOOLEAN NOT NULL DEFAULT true,
    "notifyStatusChange" BOOLEAN NOT NULL DEFAULT true,
    "notifyControllerOffline" BOOLEAN NOT NULL DEFAULT true,
    "dailyReportEnabled" BOOLEAN NOT NULL DEFAULT true,
    "dailyReportTime" TEXT NOT NULL DEFAULT '08:30',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_logs" (
    "id" TEXT NOT NULL,
    "source" "IntegrationSource" NOT NULL,
    "level" "LogLevel" NOT NULL,
    "message" TEXT NOT NULL,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "machines_serialNumber_key" ON "machines"("serialNumber");

-- CreateIndex
CREATE INDEX "machines_status_idx" ON "machines"("status");

-- CreateIndex
CREATE INDEX "machines_lifecycle_idx" ON "machines"("lifecycle");

-- CreateIndex
CREATE UNIQUE INDEX "vendotek_terminals_externalId_key" ON "vendotek_terminals"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "vendotek_terminals_machineId_key" ON "vendotek_terminals"("machineId");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_externalId_key" ON "transactions"("externalId");

-- CreateIndex
CREATE INDEX "transactions_machineId_idx" ON "transactions"("machineId");

-- CreateIndex
CREATE INDEX "transactions_occurredAt_idx" ON "transactions"("occurredAt");

-- CreateIndex
CREATE INDEX "transactions_paymentMethod_idx" ON "transactions"("paymentMethod");

-- CreateIndex
CREATE INDEX "transactions_status_idx" ON "transactions"("status");

-- CreateIndex
CREATE INDEX "containers_machineId_idx" ON "containers"("machineId");

-- CreateIndex
CREATE UNIQUE INDEX "controllers_machineId_key" ON "controllers"("machineId");

-- CreateIndex
CREATE UNIQUE INDEX "controllers_deviceId_key" ON "controllers"("deviceId");

-- CreateIndex
CREATE INDEX "controllers_machineId_idx" ON "controllers"("machineId");

-- CreateIndex
CREATE INDEX "controllers_lastSeenAt_idx" ON "controllers"("lastSeenAt");

-- CreateIndex
CREATE UNIQUE INDEX "sensors_containerId_key" ON "sensors"("containerId");

-- CreateIndex
CREATE UNIQUE INDEX "sensors_externalId_key" ON "sensors"("externalId");

-- CreateIndex
CREATE INDEX "sensors_containerId_idx" ON "sensors"("containerId");

-- CreateIndex
CREATE INDEX "sensors_lastSeenAt_idx" ON "sensors"("lastSeenAt");

-- CreateIndex
CREATE INDEX "sensor_readings_sensorId_receivedAt_idx" ON "sensor_readings"("sensorId", "receivedAt");

-- CreateIndex
CREATE INDEX "machine_events_machineId_createdAt_idx" ON "machine_events"("machineId", "createdAt");

-- CreateIndex
CREATE INDEX "notifications_type_createdAt_idx" ON "notifications"("type", "createdAt");

-- CreateIndex
CREATE INDEX "notifications_machineId_idx" ON "notifications"("machineId");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_accounts_chatId_key" ON "telegram_accounts"("chatId");

-- CreateIndex
CREATE INDEX "integration_logs_source_createdAt_idx" ON "integration_logs"("source", "createdAt");

-- AddForeignKey
ALTER TABLE "vendotek_terminals" ADD CONSTRAINT "vendotek_terminals_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "machines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "machines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_vendotekTerminalId_fkey" FOREIGN KEY ("vendotekTerminalId") REFERENCES "vendotek_terminals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "containers" ADD CONSTRAINT "containers_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "machines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "containers" ADD CONSTRAINT "containers_liquidId_fkey" FOREIGN KEY ("liquidId") REFERENCES "liquids"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "controllers" ADD CONSTRAINT "controllers_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "machines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensors" ADD CONSTRAINT "sensors_controllerId_fkey" FOREIGN KEY ("controllerId") REFERENCES "controllers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensors" ADD CONSTRAINT "sensors_containerId_fkey" FOREIGN KEY ("containerId") REFERENCES "containers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_readings" ADD CONSTRAINT "sensor_readings_sensorId_fkey" FOREIGN KEY ("sensorId") REFERENCES "sensors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "machine_events" ADD CONSTRAINT "machine_events_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "machines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "machines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
