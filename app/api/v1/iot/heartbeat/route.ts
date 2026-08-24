import { NextRequest } from "next/server";
import { recordHeartbeat, IoTAuthError } from "@/lib/iot/service";
import { heartbeatSchema } from "@/lib/validation/iot";
import { apiError, apiSuccess } from "@/lib/api/response";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = heartbeatSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Некорректный запрос", 400);
  }

  try {
    const controller = await recordHeartbeat(parsed.data);
    return apiSuccess({ status: controller.status, lastSeenAt: controller.lastSeenAt });
  } catch (error) {
    if (error instanceof IoTAuthError) {
      return apiError(error.message, 401);
    }
    console.error(error);
    return apiError("Внутренняя ошибка сервера", 500);
  }
}
