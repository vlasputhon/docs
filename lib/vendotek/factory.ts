import type { VendotekAdapter } from "./types";
import { MockVendotekAdapter } from "./mock-adapter";
import { RealVendotekAdapter } from "./real-adapter";

let cached: VendotekAdapter | null = null;

/**
 * Единственная точка выбора реализации VendotekAdapter.
 * DEMO_MODE=true (или отсутствие VENDOTEK_API_URL/VENDOTEK_API_KEY) → Mock.
 * Переключение на реальный API не требует изменений во frontend/бизнес-логике.
 */
export function getVendotekAdapter(): VendotekAdapter {
  if (cached) return cached;

  const demoMode = process.env.DEMO_MODE !== "false";
  const apiUrl = process.env.VENDOTEK_API_URL;
  const apiKey = process.env.VENDOTEK_API_KEY;

  if (!demoMode && apiUrl && apiKey) {
    cached = new RealVendotekAdapter(apiUrl, apiKey);
  } else {
    cached = new MockVendotekAdapter();
  }

  return cached;
}
