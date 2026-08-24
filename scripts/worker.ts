/**
 * Фоновый воркер «Сухой туман» (MASTER PROMPT §82, §51, §40).
 *
 * Раз в минуту:
 *  - помечает контроллеры без heartbeat дольше порога как OFFLINE;
 *  - в момент, совпадающий с TelegramAccount.dailyReportTime (Europe/Moscow),
 *    отправляет ежедневный отчёт (не чаще одного раза в день на аккаунт).
 *
 * Ограничение: отметка "уже отправлено сегодня" хранится в памяти процесса —
 * при перезапуске воркера в течение минуты совпадения возможна повторная
 * отправка. Для production рекомендуется вынести это в БД/задачу-планировщик.
 */
import { prisma } from "../lib/db/prisma";
import { checkOfflineControllers } from "../lib/iot/service";
import { sendDailyReport } from "../lib/telegram/reports";
import { logIntegration } from "../lib/logging/service";
import { APP_TIMEZONE } from "../lib/time";

const CHECK_INTERVAL_MS = 60_000;
const sentToday = new Map<string, string>(); // chatId -> "YYYY-MM-DD"

function currentHmAndDate(): { hm: string; date: string } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const hm = formatter.format(now);
  const dateFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE });
  const date = dateFormatter.format(now);
  return { hm, date };
}

async function tick() {
  try {
    const result = await checkOfflineControllers();
    if (result.offlined > 0) {
      console.log(`[worker] Контроллеров переведено в offline: ${result.offlined}`);
    }
  } catch (error) {
    console.error("[worker] Ошибка проверки offline-контроллеров", error);
  }

  try {
    const { hm, date } = currentHmAndDate();
    const accounts = await prisma.telegramAccount.findMany({ where: { dailyReportEnabled: true } });

    for (const account of accounts) {
      if (account.dailyReportTime !== hm) continue;
      if (sentToday.get(account.chatId) === date) continue;

      await sendDailyReport();
      sentToday.set(account.chatId, date);
      await logIntegration("TELEGRAM", "INFO", "Ежедневный отчёт отправлен воркером", {
        chatId: account.chatId,
      });
    }
  } catch (error) {
    console.error("[worker] Ошибка отправки ежедневного отчёта", error);
  }
}

console.log(
  `[worker] Запущен. Интервал проверки: ${CHECK_INTERVAL_MS / 1000}s. Таймзона: ${APP_TIMEZONE}`,
);
tick();
setInterval(tick, CHECK_INTERVAL_MS);
