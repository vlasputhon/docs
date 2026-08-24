import { toZonedTime, fromZonedTime } from "date-fns-tz";
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subDays,
  subMonths,
  subYears,
} from "date-fns";

export const APP_TIMEZONE = process.env.APP_TIMEZONE || "Europe/Moscow";

export type PeriodKey = "today" | "yesterday" | "week" | "month" | "year" | "custom";

export interface PeriodRange {
  /** Начало периода в UTC */
  start: Date;
  /** Конец периода (исключительно) в UTC */
  end: Date;
}

/**
 * Возвращает границы периода в UTC, рассчитанные относительно локального
 * времени APP_TIMEZONE (по умолчанию Europe/Moscow).
 */
export function getPeriodRange(period: PeriodKey, now: Date = new Date()): PeriodRange {
  const zonedNow = toZonedTime(now, APP_TIMEZONE);

  switch (period) {
    case "today":
      return toUtcRange(startOfDay(zonedNow), endOfDay(zonedNow));
    case "yesterday": {
      const y = subDays(zonedNow, 1);
      return toUtcRange(startOfDay(y), endOfDay(y));
    }
    case "week":
      return toUtcRange(
        startOfWeek(zonedNow, { weekStartsOn: 1 }),
        endOfWeek(zonedNow, { weekStartsOn: 1 }),
      );
    case "month":
      return toUtcRange(startOfMonth(zonedNow), endOfMonth(zonedNow));
    case "year":
      return toUtcRange(startOfYear(zonedNow), endOfYear(zonedNow));
    default:
      return toUtcRange(startOfDay(zonedNow), endOfDay(zonedNow));
  }
}

/** Возвращает диапазон непосредственно предшествующего сопоставимого периода. */
export function getPreviousPeriodRange(
  period: PeriodKey,
  now: Date = new Date(),
): PeriodRange | null {
  const zonedNow = toZonedTime(now, APP_TIMEZONE);

  switch (period) {
    case "today": {
      const y = subDays(zonedNow, 1);
      return toUtcRange(startOfDay(y), endOfDay(y));
    }
    case "week": {
      const w = subDays(zonedNow, 7);
      return toUtcRange(startOfWeek(w, { weekStartsOn: 1 }), endOfWeek(w, { weekStartsOn: 1 }));
    }
    case "month": {
      const m = subMonths(zonedNow, 1);
      return toUtcRange(startOfMonth(m), endOfMonth(m));
    }
    case "year": {
      const y = subYears(zonedNow, 1);
      return toUtcRange(startOfYear(y), endOfYear(y));
    }
    default:
      return null;
  }
}

function toUtcRange(zonedStart: Date, zonedEnd: Date): PeriodRange {
  return {
    start: fromZonedTime(zonedStart, APP_TIMEZONE),
    end: fromZonedTime(zonedEnd, APP_TIMEZONE),
  };
}

export function nowInAppTimezone(): Date {
  return toZonedTime(new Date(), APP_TIMEZONE);
}

export function formatDateRu(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeRu(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatTimeRu(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
