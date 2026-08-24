import { z } from "zod";

export const systemSettingsSchema = z.object({
  sensorDebounceMs: z.coerce.number().int().min(0).max(600000),
  controllerOfflineThresholdMs: z.coerce.number().int().min(60000).max(86400000),
});

export const createControllerSchema = z.object({
  name: z.string().trim().min(1, "Введите название"),
  deviceId: z.string().trim().min(1, "Введите ID устройства"),
  machineId: z.string().trim().optional(),
});

export const createLiquidSchema = z.object({
  name: z.string().trim().min(1, "Введите название"),
  description: z.string().trim().max(300).optional(),
  manufacturer: z.string().trim().max(120).optional(),
  priceRubles: z.coerce.number().min(0).max(1_000_000).optional(),
});

export const createContainerSchema = z.object({
  machineId: z.string().trim().min(1),
  name: z.string().trim().min(1, "Введите название"),
  liquidId: z.string().trim().optional(),
  threshold: z.coerce.number().int().min(0).max(100).default(20),
  position: z.coerce.number().int().min(1).max(999).optional(),
});

export const updateContainerSchema = z.object({
  name: z.string().trim().min(1, "Введите название"),
  liquidId: z.string().trim().optional().or(z.literal("")),
  position: z.coerce.number().int().min(1).max(999).optional(),
  active: z.coerce.boolean(),
});

export const receiveStockSchema = z.object({
  liquidId: z.string().trim().min(1, "Выберите химию"),
  quantityLiters: z.coerce.number().positive("Количество должно быть больше нуля").max(100_000),
  priceRubles: z.coerce.number().min(0).max(1_000_000).optional(),
  note: z.string().trim().max(300).optional(),
});

export const refillContainerSchema = z.object({
  containerId: z.string().trim().min(1),
  quantityLiters: z.coerce.number().positive("Количество должно быть больше нуля").max(1000),
  note: z.string().trim().max(300).optional(),
});

export const linkVendotekTerminalSchema = z.object({
  machineId: z.string().trim().min(1, "Выберите аппарат"),
  externalId: z.string().trim().min(1, "Введите Terminal ID из TMS"),
});
