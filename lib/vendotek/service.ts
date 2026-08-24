import { prisma } from "@/lib/db/prisma";
import { getVendotekAdapter } from "./factory";
import { parseVendotekTdoCsv } from "./csv-import";
import type {
  NormalizedPaymentMethod,
  NormalizedTerminalStatus,
  NormalizedTransaction,
  NormalizedTransactionStatus,
} from "./types";
import { recomputeMachineStatus } from "@/lib/machines/service";
import { logIntegration } from "@/lib/logging/service";
import type { PaymentMethod, TransactionStatus, TerminalStatus } from "@prisma/client";

const PAYMENT_METHOD_MAP: Record<NormalizedPaymentMethod, PaymentMethod> = {
  CASH: "CASH",
  CARD: "CARD",
  SBP: "SBP",
  OTHER: "OTHER",
};

const TRANSACTION_STATUS_MAP: Record<NormalizedTransactionStatus, TransactionStatus> = {
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
  UNKNOWN: "UNKNOWN",
};

const TERMINAL_STATUS_MAP: Record<NormalizedTerminalStatus, TerminalStatus> = {
  ONLINE: "ONLINE",
  OFFLINE: "OFFLINE",
  ERROR: "ERROR",
  UNKNOWN: "UNKNOWN",
};

export interface SyncResult {
  newTransactions: number;
  updatedTransactions: number;
  terminalsSynced: number;
  errors: number;
}

/**
 * Upsert одной нормализованной транзакции по externalId (UNIQUE). Общая
 * логика для живой синхронизации через VendotekAdapter и для ручного
 * импорта CSV-отчёта — оба пути должны одинаково не создавать дублей.
 */
async function upsertTransaction(
  tx: NormalizedTransaction,
  terminal: { id: string; machineId: string },
): Promise<"created" | "updated"> {
  const existing = await prisma.transaction.findUnique({ where: { externalId: tx.externalId } });

  await prisma.transaction.upsert({
    where: { externalId: tx.externalId },
    create: {
      externalId: tx.externalId,
      machineId: terminal.machineId,
      vendotekTerminalId: terminal.id,
      amount: tx.amount,
      currency: tx.currency,
      paymentMethod: PAYMENT_METHOD_MAP[tx.paymentMethod],
      status: TRANSACTION_STATUS_MAP[tx.status],
      occurredAt: tx.occurredAt,
      rawPayload: tx.raw as never,
    },
    update: {
      amount: tx.amount,
      paymentMethod: PAYMENT_METHOD_MAP[tx.paymentMethod],
      status: TRANSACTION_STATUS_MAP[tx.status],
      rawPayload: tx.raw as never,
    },
  });

  return existing ? "updated" : "created";
}

/**
 * Синхронизирует терминалы и транзакции из VendotekAdapter в базу данных.
 * Идемпотентна: транзакции upsert-ятся по externalId (UNIQUE), поэтому
 * повторный запуск не создаёт дублей (MASTER PROMPT §57-58, §98).
 */
export async function syncVendotek(sinceDays = 30): Promise<SyncResult> {
  const adapter = getVendotekAdapter();
  const since = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000);
  const until = new Date();

  const result: SyncResult = {
    newTransactions: 0,
    updatedTransactions: 0,
    terminalsSynced: 0,
    errors: 0,
  };

  try {
    const terminals = await adapter.getTerminals();

    for (const terminal of terminals) {
      const existing = await prisma.vendotekTerminal.findUnique({
        where: { externalId: terminal.externalId },
      });
      if (!existing) continue; // терминал ещё не привязан ни к одному автомату

      await prisma.vendotekTerminal.update({
        where: { id: existing.id },
        data: {
          status: TERMINAL_STATUS_MAP[terminal.status],
          serialNumber: terminal.serialNumber,
          lastSyncAt: new Date(),
          lastSyncError: null,
        },
      });
      result.terminalsSynced += 1;
    }

    const transactions = await adapter.getTransactions({ since, until });

    for (const tx of transactions) {
      const terminal = await prisma.vendotekTerminal.findUnique({
        where: { externalId: tx.terminalExternalId },
      });
      if (!terminal) continue;

      const outcome = await upsertTransaction(tx, terminal);
      if (outcome === "created") {
        result.newTransactions += 1;
      } else {
        result.updatedTransactions += 1;
      }
    }

    const machineIds = await prisma.vendotekTerminal.findMany({ select: { machineId: true } });
    for (const { machineId } of machineIds) {
      await recomputeMachineStatus(machineId);
    }

    await logIntegration("VENDOTEK", "INFO", "Синхронизация Vendotek завершена", { ...result });
  } catch (error) {
    result.errors += 1;
    await logIntegration("VENDOTEK", "ERROR", "Ошибка синхронизации Vendotek", {
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }

  return result;
}

export async function testVendotekConnection() {
  const adapter = getVendotekAdapter();
  try {
    const res = await adapter.testConnection();
    await logIntegration("VENDOTEK", res.ok ? "INFO" : "ERROR", res.message);
    return res;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logIntegration("VENDOTEK", "ERROR", message);
    return { ok: false, message };
  }
}

export interface CsvImportResult {
  totalRows: number;
  imported: number;
  updated: number;
  skippedRows: number;
  unmatchedTerminalIds: string[];
}

/**
 * Импортирует отчёт TDO/TDU, выгруженный вручную из личного кабинета TMS
 * (Vendotek не предоставляет REST API для получения этих же данных
 * программно — см. lib/vendotek/csv-import.ts). Идемпотентна: как и
 * syncVendotek, upsert-ит транзакции по externalId, поэтому повторная
 * загрузка того же или пересекающегося периода не создаёт дублей.
 * Терминалы, ещё не привязанные ни к одному автомату (linkVendotekTerminal),
 * пропускаются — их Terminal ID возвращается в unmatchedTerminalIds.
 */
export async function importVendotekCsvReport(csvText: string): Promise<CsvImportResult> {
  const { transactions, skippedRows } = parseVendotekTdoCsv(csvText);

  const result: CsvImportResult = {
    totalRows: transactions.length + skippedRows,
    imported: 0,
    updated: 0,
    skippedRows,
    unmatchedTerminalIds: [],
  };

  const unmatched = new Set<string>();

  for (const tx of transactions) {
    const terminal = await prisma.vendotekTerminal.findUnique({
      where: { externalId: tx.terminalExternalId },
    });
    if (!terminal) {
      unmatched.add(tx.terminalExternalId);
      continue;
    }

    const outcome = await upsertTransaction(tx, terminal);
    if (outcome === "created") {
      result.imported += 1;
    } else {
      result.updated += 1;
    }
  }

  result.unmatchedTerminalIds = [...unmatched];

  await logIntegration("VENDOTEK", "INFO", "Импорт CSV-отчёта Vendotek завершён", { ...result });

  return result;
}

/**
 * Привязывает реальный терминал Vendotek (Terminal ID из TMS, напр.
 * "VP487017") к автомату. Если у автомата уже есть терминал (например,
 * заведённый в demo-seed), его externalId переписывается на реальный —
 * связь "один автомат = один терминал" (VendotekTerminal.machineId
 * @unique) не позволяет создать второй.
 */
export async function linkVendotekTerminal(machineId: string, externalId: string) {
  const existingForMachine = await prisma.vendotekTerminal.findUnique({ where: { machineId } });
  if (existingForMachine) {
    return prisma.vendotekTerminal.update({
      where: { id: existingForMachine.id },
      data: { externalId },
    });
  }

  return prisma.vendotekTerminal.upsert({
    where: { externalId },
    create: { externalId, machineId, status: "UNKNOWN" },
    update: { machineId },
  });
}
