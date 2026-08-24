import { describe, it, expect } from "vitest";
import { MockVendotekAdapter } from "@/lib/vendotek/mock-adapter";

describe("MockVendotekAdapter", () => {
  const adapter = new MockVendotekAdapter();

  it("reports connection ok", async () => {
    const res = await adapter.testConnection();
    expect(res.ok).toBe(true);
  });

  it("returns 5 terminals with one in ERROR", async () => {
    const terminals = await adapter.getTerminals();
    expect(terminals).toHaveLength(5);
    expect(terminals.filter((t) => t.status === "ERROR")).toHaveLength(1);
  });

  it("generates 300+ transactions over 30 days", async () => {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const until = new Date();
    const transactions = await adapter.getTransactions({ since, until });
    expect(transactions.length).toBeGreaterThanOrEqual(300);
  });

  it("generates unique externalId per transaction (idempotency key)", async () => {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const until = new Date();
    const transactions = await adapter.getTransactions({ since, until });
    const ids = new Set(transactions.map((t) => t.externalId));
    expect(ids.size).toBe(transactions.length);
  });

  it("is deterministic across calls (same params → same data)", async () => {
    const since = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    const until = new Date(Date.now());
    const a = await adapter.getTransactions({ since, until });
    const b = await adapter.getTransactions({ since, until });
    expect(a.length).toBe(b.length);
    expect(a.map((t) => t.externalId)).toEqual(b.map((t) => t.externalId));
  });
});
