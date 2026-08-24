import { prisma } from "@/lib/db/prisma";
import { logIntegration } from "@/lib/logging/service";

const TELEGRAM_API_BASE = "https://api.telegram.org";

export interface SendMessageResult {
  ok: boolean;
  telegramMessageId?: string;
  error?: string;
}

function isConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

/**
 * Низкоуровневая отправка сообщения в Telegram. Если TELEGRAM_BOT_TOKEN не
 * задан, работает в mock/test-режиме: сообщение только логируется
 * (MASTER PROMPT §103) — остальная система продолжает работать без Telegram.
 */
export async function sendTelegramMessage(
  chatId: string,
  text: string,
): Promise<SendMessageResult> {
  if (!isConfigured()) {
    await logIntegration(
      "TELEGRAM",
      "INFO",
      "Mock-отправка Telegram (TELEGRAM_BOT_TOKEN не задан)",
      {
        chatId,
        preview: text.slice(0, 120),
      },
    );
    return { ok: true, telegramMessageId: `mock-${Date.now()}` };
  }

  const token = process.env.TELEGRAM_BOT_TOKEN!;

  try {
    const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });

    const data = (await res.json()) as {
      ok: boolean;
      result?: { message_id: number };
      description?: string;
    };

    if (!data.ok) {
      await logIntegration(
        "TELEGRAM",
        "ERROR",
        `Ошибка отправки Telegram: ${data.description ?? "unknown"}`,
      );
      return { ok: false, error: data.description ?? "unknown error" };
    }

    return { ok: true, telegramMessageId: String(data.result?.message_id ?? "") };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logIntegration("TELEGRAM", "ERROR", `Сбой соединения с Telegram: ${message}`);
    return { ok: false, error: message };
  }
}

/** Отправляет сообщение всем привязанным Telegram-аккаунтам владельца. */
export async function broadcastToOwner(text: string): Promise<SendMessageResult[]> {
  const accounts = await prisma.telegramAccount.findMany();
  if (accounts.length === 0) {
    await logIntegration(
      "TELEGRAM",
      "INFO",
      "Telegram-аккаунт не привязан, уведомление не отправлено",
    );
    return [];
  }
  return Promise.all(accounts.map((a) => sendTelegramMessage(a.chatId, text)));
}

export function isTelegramConfigured(): boolean {
  return isConfigured();
}
