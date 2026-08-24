import type {
  GetTransactionsParams,
  NormalizedTerminal,
  NormalizedTerminalError,
  NormalizedTransaction,
  TestConnectionResult,
  VendotekAdapter,
} from "./types";

/**
 * RealVendotekAdapter — REQUIRES API DOCUMENTATION.
 *
 * В каталоге docs/ на момент реализации отсутствует официальная
 * API-документация Vendotek VN / TMS / VTK. Согласно MASTER PROMPT §6-§8,
 * запрещено придумывать URL, endpoint, HTTP methods, authentication headers,
 * параметры, response-поля, webhook-и, названия полей и rate limits.
 *
 * Этот класс — заготовка адаптера с тем же контрактом (VendotekAdapter), что
 * и MockVendotekAdapter. Как только появится официальная документация:
 *   1. заполнить VENDOTEK_API_URL и VENDOTEK_API_KEY в .env;
 *   2. реализовать методы ниже согласно реальному API;
 *   3. переключить lib/vendotek/factory.ts на RealVendotekAdapter;
 *   4. не менять бизнес-логику и frontend — они зависят только от
 *      нормализованных типов из lib/vendotek/types.ts.
 */
export class RealVendotekAdapter implements VendotekAdapter {
  readonly name = "real";

  constructor(
    private readonly apiUrl: string,
    private readonly apiKey: string,
  ) {}

  async testConnection(): Promise<TestConnectionResult> {
    // TODO REQUIRES API DOCUMENTATION: реальный health-check endpoint Vendotek.
    throw new Error(
      "RealVendotekAdapter не реализован: отсутствует официальная API-документация Vendotek (REQUIRES API DOCUMENTATION)",
    );
  }

  async getTerminals(): Promise<NormalizedTerminal[]> {
    // TODO REQUIRES API DOCUMENTATION
    throw new Error("RealVendotekAdapter.getTerminals: REQUIRES API DOCUMENTATION");
  }

  async getTerminalStatus(_terminalExternalId: string): Promise<NormalizedTerminal | null> {
    // TODO REQUIRES API DOCUMENTATION
    throw new Error("RealVendotekAdapter.getTerminalStatus: REQUIRES API DOCUMENTATION");
  }

  async getTransactions(_params: GetTransactionsParams): Promise<NormalizedTransaction[]> {
    // TODO REQUIRES API DOCUMENTATION
    throw new Error("RealVendotekAdapter.getTransactions: REQUIRES API DOCUMENTATION");
  }

  async getErrors(_params: { since: Date; until: Date }): Promise<NormalizedTerminalError[]> {
    // TODO REQUIRES API DOCUMENTATION
    throw new Error("RealVendotekAdapter.getErrors: REQUIRES API DOCUMENTATION");
  }
}
