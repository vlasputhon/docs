import { NextRequest, NextResponse } from "next/server";
import { processTelegramUpdate } from "@/lib/telegram/commands";

/**
 * Webhook для входящих обновлений Telegram. Публичный endpoint (Telegram
 * не может пройти нашу сессионную авторизацию), поэтому проверяем
 * секретный заголовок, если он настроен через setWebhook(secret_token).
 */
export async function POST(request: NextRequest) {
  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (configuredSecret) {
    const header = request.headers.get("x-telegram-bot-api-secret-token");
    if (header !== configuredSecret) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
  }

  const update = await request.json().catch(() => null);
  if (update) {
    await processTelegramUpdate(update).catch((error) =>
      console.error("Telegram webhook error", error),
    );
  }

  // Telegram ожидает 200 OK независимо от результата обработки, иначе повторяет доставку.
  return NextResponse.json({ ok: true });
}
