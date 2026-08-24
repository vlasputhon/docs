import { NextRequest } from "next/server";
import { checkOfflineControllers } from "@/lib/iot/service";
import { apiError, withApiErrorHandling } from "@/lib/api/response";

/**
 * Обслуживающий endpoint для внешнего планировщика (cron), который
 * периодически помечает контроллеры без heartbeat как OFFLINE
 * (MASTER PROMPT §51). Защищён общим IOT_SECRET, а не пользовательской
 * сессией — вызывается сервером/cron, а не браузером.
 */
export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-iot-secret");
  if (!process.env.IOT_SECRET || secret !== process.env.IOT_SECRET) {
    return apiError("Неверный секрет", 401);
  }
  return withApiErrorHandling(() => checkOfflineControllers());
}
