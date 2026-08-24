import { NextRequest } from "next/server";
import { recordSensorReadings, IoTAuthError } from "@/lib/iot/service";
import { sensorBatchSchema } from "@/lib/validation/iot";
import { apiError, apiSuccess } from "@/lib/api/response";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = sensorBatchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Некорректный запрос", 400);
  }

  try {
    const result = await recordSensorReadings(parsed.data);
    return apiSuccess(result);
  } catch (error) {
    if (error instanceof IoTAuthError) {
      return apiError(error.message, 401);
    }
    console.error(error);
    return apiError("Внутренняя ошибка сервера", 500);
  }
}
