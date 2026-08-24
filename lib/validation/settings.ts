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
});

export const createContainerSchema = z.object({
  machineId: z.string().trim().min(1),
  name: z.string().trim().min(1, "Введите название"),
  liquidId: z.string().trim().optional(),
  threshold: z.coerce.number().int().min(0).max(100).default(20),
});
