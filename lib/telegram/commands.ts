import { prisma } from "@/lib/db/prisma";
import { getAnalyticsSummary } from "@/lib/analytics/service";
import { formatRubles } from "@/lib/money";
import { statusLabel } from "@/lib/machines/service";
import { buildDailyReportText, buildMonthlyReportText, buildYearlyReportText } from "./reports";
import { sendTelegramMessage } from "./service";

async function linkAccount(chatId: string, username?: string) {
  await prisma.telegramAccount.upsert({
    where: { chatId },
    create: { chatId, username },
    update: { username },
  });
}

async function commandStart(chatId: string, username?: string): Promise<string> {
  await linkAccount(chatId, username);
  return [
    "👋 Добро пожаловать в «Сухой туман»!",
    "",
    "Этот бот присылает отчёты и уведомления по вашим автоматам.",
    "",
    "Доступные команды:",
    "/status — состояние автоматов и жидкостей",
    "/today — отчёт за сегодня",
    "/week — отчёт за неделю",
    "/month — отчёт за месяц",
    "/year — отчёт за год",
    "/machines — список автоматов",
  ].join("\n");
}

async function commandStatus(): Promise<string> {
  const machines = await prisma.machine.findMany({
    where: { lifecycle: "ACTIVE" },
    include: { containers: { include: { liquid: true } } },
    orderBy: { name: "asc" },
  });

  const machineLines = machines.map((m) => `${statusLabel(m.status)} ${m.name}`);

  const liquidLines: string[] = [];
  for (const m of machines) {
    for (const c of m.containers.filter((c) => c.active)) {
      const icon = c.status === "LOW_LEVEL" ? "🔴" : c.status === "NORMAL" ? "🟢" : "⚪";
      liquidLines.push(`${icon} ${c.liquid?.name ?? c.name}`);
    }
  }

  return ["Состояние автоматов", "", ...machineLines, "", "Жидкости:", "", ...liquidLines].join(
    "\n",
  );
}

async function commandPeriod(period: "today" | "week" | "month" | "year"): Promise<string> {
  const emoji = { today: "📊", week: "🗓", month: "📆", year: "📅" }[period];
  const label = { today: "Сегодня", week: "За неделю", month: "За месяц", year: "За год" }[period];
  const summary = await getAnalyticsSummary({ period });

  return [
    `${emoji} ${label}`,
    "",
    `Продаж: ${summary.salesCount}`,
    `Выручка: ${formatRubles(summary.revenue)}`,
    `Средний чек: ${formatRubles(summary.averageCheck)}`,
    "",
    `💳 Карты: ${formatRubles(summary.cardRevenue)}`,
    `🟢 СБП: ${formatRubles(summary.sbpRevenue)}`,
    `💵 Наличные: ${formatRubles(summary.cashRevenue)}`,
  ].join("\n");
}

async function commandMachines(): Promise<string> {
  const machines = await prisma.machine.findMany({
    where: { lifecycle: "ACTIVE" },
    orderBy: { name: "asc" },
  });

  if (machines.length === 0) return "Автоматы ещё не добавлены.";

  return [
    "Автоматы",
    "",
    ...machines.map((m) => `${statusLabel(m.status)} ${m.name} — ${m.location}`),
  ].join("\n");
}

export async function handleTelegramCommand(
  text: string,
  chatId: string,
  username?: string,
): Promise<string> {
  const command = text.trim().split(/\s+/)[0].toLowerCase();

  switch (command) {
    case "/start":
      return commandStart(chatId, username);
    case "/status":
      return commandStatus();
    case "/today":
      return commandPeriod("today");
    case "/week":
      return commandPeriod("week");
    case "/month":
      return commandPeriod("month");
    case "/year":
      return commandPeriod("year");
    case "/machines":
      return commandMachines();
    default:
      return "Неизвестная команда. Доступно: /status /today /week /month /year /machines";
  }
}

/** Обрабатывает входящее обновление Telegram webhook и отправляет ответ. */
export async function processTelegramUpdate(update: {
  message?: { chat: { id: number | string; username?: string }; text?: string };
}) {
  const message = update.message;
  if (!message?.text) return;

  const chatId = String(message.chat.id);
  const reply = await handleTelegramCommand(message.text, chatId, message.chat.username);
  await sendTelegramMessage(chatId, reply);
}

export { buildDailyReportText, buildMonthlyReportText, buildYearlyReportText };
