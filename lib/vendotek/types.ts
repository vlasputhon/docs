/**
 * Нормализованная доменная модель Vendotek.
 *
 * ВАЖНО: реального API Vendotek в docs/ не обнаружено (REQUIRES API
 * DOCUMENTATION). Поля ниже основаны только на требованиях MASTER PROMPT
 * (§5, §18-20) и являются МИНИМАЛЬНЫМ достаточным контрактом для бизнес-логики
 * приложения. Бизнес-логика зависит только от этих типов, а не от полей
 * реального API Vendotek — при появлении документации меняется только
 * RealVendotekAdapter (lib/vendotek/real-adapter.ts).
 */

export type NormalizedPaymentMethod = "CASH" | "CARD" | "SBP" | "OTHER";

export type NormalizedTransactionStatus =
  "SUCCESS" | "FAILED" | "CANCELLED" | "REFUNDED" | "UNKNOWN";

export type NormalizedTerminalStatus = "ONLINE" | "OFFLINE" | "ERROR" | "UNKNOWN";

export interface NormalizedTerminal {
  externalId: string;
  serialNumber?: string;
  name: string;
  status: NormalizedTerminalStatus;
  lastSeenAt?: Date;
}

export interface NormalizedTransaction {
  externalId: string;
  terminalExternalId: string;
  /** Сумма в копейках */
  amount: number;
  currency: string;
  paymentMethod: NormalizedPaymentMethod;
  status: NormalizedTransactionStatus;
  occurredAt: Date;
  raw: unknown;
}

export interface NormalizedTerminalError {
  terminalExternalId: string;
  code: string;
  message: string;
  occurredAt: Date;
}

export interface GetTransactionsParams {
  since: Date;
  until: Date;
  terminalExternalId?: string;
}

export interface TestConnectionResult {
  ok: boolean;
  message: string;
  latencyMs?: number;
}

/**
 * Порт (интерфейс), через который бизнес-логика получает данные Vendotek.
 * Frontend НИКОГДА не обращается к Vendotek напрямую — только через backend,
 * который использует реализацию этого интерфейса.
 */
export interface VendotekAdapter {
  readonly name: string;
  testConnection(): Promise<TestConnectionResult>;
  getTerminals(): Promise<NormalizedTerminal[]>;
  getTerminalStatus(terminalExternalId: string): Promise<NormalizedTerminal | null>;
  getTransactions(params: GetTransactionsParams): Promise<NormalizedTransaction[]>;
  getErrors(params: { since: Date; until: Date }): Promise<NormalizedTerminalError[]>;
}
