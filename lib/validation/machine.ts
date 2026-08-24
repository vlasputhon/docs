import { z } from "zod";

export const createMachineSchema = z.object({
  name: z.string().trim().min(1, "Введите название").max(120),
  location: z.string().trim().min(1, "Введите адрес").max(200),
  serialNumber: z.string().trim().max(80).optional().or(z.literal("")),
  comment: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type CreateMachineInput = z.infer<typeof createMachineSchema>;

export const updateMachineSchema = createMachineSchema.partial();
