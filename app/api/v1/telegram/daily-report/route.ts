import { NextRequest } from "next/server";
import { sendDailyReport } from "@/lib/telegram/reports";
import { apiError, withApiErrorHandling } from "@/lib/api/response";

/**
 * Endpoint для внешнего планировщика (cron), отправляющий ежедневный отчёт
 * в настроенное время (TelegramAccount.dailyReportTime), см. README.
 * Защищён CRON_SECRET, а не пользовательской сессией.
 */
export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return apiError("Неверный секрет", 401);
  }
  return withApiErrorHandling(() => sendDailyReport());
}
