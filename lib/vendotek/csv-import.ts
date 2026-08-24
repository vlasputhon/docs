import { rublesToKopecks } from "@/lib/money";
import type {
  NormalizedPaymentMethod,
  NormalizedTransaction,
  NormalizedTransactionStatus,
} from "./types";

/**
 * Парсит отчёт TDO/TDU, выгруженный вручную из личного кабинета Vendotek TMS
 * (Отчёты → TDO/TDU → Экспорт → CSV). Vendotek не публикует REST API для
 * программного получения этих же данных — предоставленная документация
 * (TMS-MAN, Pulse, EzPOS) описывает только веб-кабинет и монтаж/настройку
 * терминала (см. lib/vendotek/types.ts). Формат ниже подтверждён реальным
 * файлом экспорта, а не предположениями.
 *
 * Формат файла: первая строка "sep=;", затем заголовок и строки данных,
 * разделитель ";". Разбор идёт по именам колонок, а не по порядку — это
 * переживёт изменение порядка столбцов в будущих экспортах TMS.
 */

export interface CsvParseResult {
  transactions: NormalizedTransaction[];
  terminalIds: string[];
  skippedRows: number;
}

function splitCsvLine(line: string): string[] {
  return line.split(";").map((v) => v.trim());
}

function parseAmount(value: string | undefined): number {
  const n = Number.parseFloat((value ?? "0").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** Извлекает порядковый номер фискального чека (i=...) из ссылки/данных QR-кода. */
function extractReceiptSeq(qr: string): string | null {
  const match = qr.match(/[?&]i=(\d+)/);
  return match ? match[1] : null;
}

function detectPaymentMethod(row: Record<string, string>): NormalizedPaymentMethod {
  const cash = parseAmount(row["Cash Amount"]);
  const cashless = parseAmount(row["Cashless Amount"]);
  const issuer = (row["Issuer"] ?? "").trim();

  if (cash > 0 && cashless === 0) return "CASH";

  if (issuer) {
    const upper = issuer.toUpperCase();
    // В образце реального экспорта СБП не встретился — эвристика на случай,
    // если Vendotek маркирует такие платежи через Issuer/POS Entry Mode.
    if (upper.includes("SBP") || upper.includes("НСПК") || upper.includes("FASTER PAYMENT")) {
      return "SBP";
    }
    return "CARD";
  }

  return "OTHER";
}

function detectStatus(row: Record<string, string>): NormalizedTransactionStatus {
  if (row["Cancelled"] === "true") return "CANCELLED";
  if (row["Approved"] === "true" && row["Completed"] === "true") return "SUCCESS";
  if (row["Approved"] === "false") return "FAILED";
  return "UNKNOWN";
}

export function parseVendotekTdoCsv(csvText: string): CsvParseResult {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { transactions: [], terminalIds: [], skippedRows: 0 };
  }

  let rest = lines;
  if (rest[0].trim().toLowerCase().startsWith("sep=")) {
    rest = rest.slice(1);
  }
  if (rest.length === 0) {
    return { transactions: [], terminalIds: [], skippedRows: 0 };
  }

  const header = splitCsvLine(rest[0]);
  const dataLines = rest.slice(1);

  const transactions: NormalizedTransaction[] = [];
  const terminalIds = new Set<string>();
  let skippedRows = 0;

  for (const line of dataLines) {
    const values = splitCsvLine(line);
    const row: Record<string, string> = {};
    header.forEach((key, i) => {
      row[key] = values[i] ?? "";
    });

    const terminalId = row["Terminal ID"];
    const dateTime = row["Date / Time"];
    if (!terminalId || !dateTime) {
      skippedRows += 1;
      continue;
    }

    const occurredAt = new Date(dateTime.replace(" ", "T"));
    if (Number.isNaN(occurredAt.getTime())) {
      skippedRows += 1;
      continue;
    }

    const amountRubles = parseAmount(row["Amount"]);
    const receiptSeq = extractReceiptSeq(row["QR (fiscal)"] ?? "");
    // У отклонённых/несостоявшихся операций фискальный чек не формируется,
    // поэтому receiptSeq нет — собираем детерминированный ключ из
    // неизменяемых полей строки, чтобы повторная выгрузка того же периода
    // не создавала дублей.
    const externalId = receiptSeq
      ? `vendotek-csv:${terminalId}:${receiptSeq}`
      : `vendotek-csv:${terminalId}:${dateTime}:${amountRubles}:${row["Response Code"] ?? ""}:${row["PAN"] ?? ""}`;

    terminalIds.add(terminalId);

    transactions.push({
      externalId,
      terminalExternalId: terminalId,
      amount: rublesToKopecks(amountRubles),
      currency: row["Currency"] || "RUB",
      paymentMethod: detectPaymentMethod(row),
      status: detectStatus(row),
      occurredAt,
      raw: row,
    });
  }

  return { transactions, terminalIds: [...terminalIds], skippedRows };
}
