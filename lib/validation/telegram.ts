import { z } from "zod";

export const telegramSettingsSchema = z.object({
  notifyLowLiquid: z.coerce.boolean(),
  notifyMachineError: z.coerce.boolean(),
  notifyStatusChange: z.coerce.boolean(),
  notifyControllerOffline: z.coerce.boolean(),
  dailyReportEnabled: z.coerce.boolean(),
  dailyReportTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Формат времени ЧЧ:ММ"),
});

export type TelegramSettingsInput = z.infer<typeof telegramSettingsSchema>;
