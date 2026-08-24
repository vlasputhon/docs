import type { ContainerStatus } from "@prisma/client";

/**
 * XKC-Y25 — дискретный датчик контрольного уровня. Он НЕ измеряет процент
 * заполнения физически, поэтому здесь никогда не показывается число вида
 * "73%" — только бинарное состояние относительно контрольного порога
 * (MASTER PROMPT §31).
 */
export function liquidStatusLabel(status: ContainerStatus): string {
  switch (status) {
    case "NORMAL":
      return "Выше минимального уровня";
    case "LOW_LEVEL":
      return "Требуется пополнение";
    default:
      return "Нет данных";
  }
}

export function liquidStatusDot(status: ContainerStatus): string {
  switch (status) {
    case "NORMAL":
      return "🟢";
    case "LOW_LEVEL":
      return "🔴";
    default:
      return "⚪";
  }
}
