import { z } from "zod";

export const heartbeatSchema = z.object({
  controllerId: z.string().min(1),
  secret: z.string().min(1),
  timestamp: z.string().min(1),
  firmwareVersion: z.string().optional(),
  status: z.string().optional(),
});

export const sensorBatchSchema = z.object({
  controllerId: z.string().min(1),
  secret: z.string().min(1),
  timestamp: z.string().min(1),
  sensors: z
    .array(
      z.object({
        sensorId: z.string().min(1),
        state: z.enum(["NORMAL", "LOW_LEVEL", "UNKNOWN"]),
      }),
    )
    .min(1),
});
