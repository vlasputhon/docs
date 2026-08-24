import { NextResponse } from "next/server";

/** Единый формат ответа API. Пользователю/клиенту никогда не отдаётся stack trace (MASTER PROMPT §59, §96). */
export function apiSuccess<T>(data: T, init?: number) {
  return NextResponse.json({ ok: true, data }, { status: init ?? 200 });
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

/** Ошибка, чей message безопасно показать клиенту API (не содержит внутренних деталей). */
export class PublicApiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export async function withApiErrorHandling<T>(fn: () => Promise<T>): Promise<NextResponse> {
  try {
    const data = await fn();
    return apiSuccess(data);
  } catch (error) {
    console.error(error);
    if (error instanceof PublicApiError) {
      return apiError(error.message, error.status);
    }
    return apiError("Внутренняя ошибка сервера", 500);
  }
}
