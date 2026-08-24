import { prisma } from "@/lib/db/prisma";
import type { IntegrationSource, LogLevel } from "@prisma/client";

/**
 * Структурированное логирование интеграций в БД. НИКОГДА не логировать
 * пароли, API-ключи, токены Telegram-бота или другие секреты (MASTER PROMPT §60).
 */
export async function logIntegration(
  source: IntegrationSource,
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>,
) {
  try {
    await prisma.integrationLog.create({
      data: { source, level, message, meta: meta ? (meta as never) : undefined },
    });
  } catch {
    // Логирование не должно ронять основной поток выполнения.
    console.error(`[${source}] ${level}: ${message}`);
  }
}
