import type {
  GetTransactionsParams,
  NormalizedTerminal,
  NormalizedTerminalError,
  NormalizedTransaction,
  TestConnectionResult,
  VendotekAdapter,
} from "./types";
import { mockErrors, mockTerminals, mockTransactions } from "./mock-data";

/**
 * MockVendotekAdapter — используется, когда DEMO_MODE=true или реальный
 * API Vendotek недоступен/не задокументирован. Полностью самодостаточен,
 * не делает сетевых запросов. Приложение может работать целиком на этом
 * адаптере (MASTER PROMPT §6).
 */
export class MockVendotekAdapter implements VendotekAdapter {
  readonly name = "mock";

  async testConnection(): Promise<TestConnectionResult> {
    return { ok: true, message: "Mock-адаптер Vendotek активен (DEMO_MODE)", latencyMs: 5 };
  }

  async getTerminals(): Promise<NormalizedTerminal[]> {
    return mockTerminals();
  }

  async getTerminalStatus(terminalExternalId: string): Promise<NormalizedTerminal | null> {
    const terminal = mockTerminals().find((t) => t.externalId === terminalExternalId);
    return terminal ?? null;
  }

  async getTransactions(params: GetTransactionsParams): Promise<NormalizedTransaction[]> {
    const all = mockTransactions(params.since, params.until);
    if (params.terminalExternalId) {
      return all.filter((t) => t.terminalExternalId === params.terminalExternalId);
    }
    return all;
  }

  async getErrors(params: { since: Date; until: Date }): Promise<NormalizedTerminalError[]> {
    return mockErrors(params.since, params.until);
  }
}
