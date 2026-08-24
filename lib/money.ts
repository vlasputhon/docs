/**
 * Деньги хранятся и передаются как целые копейки (Int), чтобы избежать
 * ошибок округления JavaScript floating point (см. MASTER PROMPT §21).
 */

export function kopecksToRubles(kopecks: number): number {
  return kopecks / 100;
}

export function rublesToKopecks(rubles: number): number {
  return Math.round(rubles * 100);
}

export function formatRubles(kopecks: number): string {
  const rubles = kopecksToRubles(kopecks);
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: rubles % 1 === 0 ? 0 : 2,
  }).format(rubles);
}
