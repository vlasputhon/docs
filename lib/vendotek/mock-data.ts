import type {
  NormalizedPaymentMethod,
  NormalizedTerminal,
  NormalizedTerminalError,
  NormalizedTransaction,
  NormalizedTransactionStatus,
} from "./types";

/** Детерминированный ГПСЧ (mulberry32), чтобы demo-данные были воспроизводимы. */
function mulberry32(seed: number) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MOCK_TERMINAL_IDS = ["VN-1001", "VN-1002", "VN-1003", "VN-1004", "VN-1005"] as const;

const TERMINAL_STATUS: Record<string, NormalizedTerminal["status"]> = {
  "VN-1001": "ONLINE",
  "VN-1002": "ONLINE",
  "VN-1003": "ONLINE",
  "VN-1004": "ONLINE",
  "VN-1005": "ERROR",
};

export function mockTerminals(now: Date = new Date()): NormalizedTerminal[] {
  return MOCK_TERMINAL_IDS.map((id, i) => ({
    externalId: id,
    serialNumber: `SN-${100000 + i}`,
    name: `Терминал ${id}`,
    status: TERMINAL_STATUS[id],
    lastSeenAt:
      TERMINAL_STATUS[id] === "ERROR" ? new Date(now.getTime() - 6 * 60 * 60 * 1000) : now,
  }));
}

const PAYMENT_WEIGHTS: [NormalizedPaymentMethod, number][] = [
  ["CARD", 0.5],
  ["SBP", 0.3],
  ["CASH", 0.18],
  ["OTHER", 0.02],
];

const STATUS_WEIGHTS: [NormalizedTransactionStatus, number][] = [
  ["SUCCESS", 0.88],
  ["CANCELLED", 0.06],
  ["FAILED", 0.04],
  ["REFUNDED", 0.02],
];

function weightedPick<T>(weights: [T, number][], rnd: number): T {
  let acc = 0;
  for (const [value, weight] of weights) {
    acc += weight;
    if (rnd <= acc) return value;
  }
  return weights[weights.length - 1][0];
}

/** Генерирует ~60-75 транзакций на терминал за период [since, until). */
export function mockTransactions(since: Date, until: Date): NormalizedTransaction[] {
  const transactions: NormalizedTransaction[] = [];
  const rnd = mulberry32(20260101);

  const dayMs = 24 * 60 * 60 * 1000;
  const totalDays = Math.max(1, Math.round((until.getTime() - since.getTime()) / dayMs));

  for (const terminalId of MOCK_TERMINAL_IDS) {
    // терминал в ошибке продаёт заметно меньше
    const isErrorTerminal = TERMINAL_STATUS[terminalId] === "ERROR";
    const perDayBase = isErrorTerminal ? 0.8 : 2.6;

    let seq = 0;
    for (let d = 0; d < totalDays; d++) {
      const dayStart = new Date(since.getTime() + d * dayMs);
      const salesToday = Math.max(0, Math.round(perDayBase + (rnd() - 0.5) * 3));

      for (let s = 0; s < salesToday; s++) {
        seq += 1;
        const offsetMs = Math.floor(rnd() * dayMs);
        const occurredAt = new Date(dayStart.getTime() + offsetMs);
        if (occurredAt > until) continue;

        const amountRub = 150 + Math.floor(rnd() * 8) * 50; // 150..500 шаг 50
        const paymentMethod = weightedPick(PAYMENT_WEIGHTS, rnd());
        const status = weightedPick(STATUS_WEIGHTS, rnd());

        transactions.push({
          externalId: `${terminalId}-TXN-${d}-${seq}`,
          terminalExternalId: terminalId,
          amount: amountRub * 100,
          currency: "RUB",
          paymentMethod,
          status,
          occurredAt,
          raw: {
            source: "mock-vendotek",
            terminalId,
            amountRub,
            paymentMethod,
            status,
          },
        });
      }
    }
  }

  return transactions;
}

export function mockErrors(since: Date, until: Date): NormalizedTerminalError[] {
  return [
    {
      terminalExternalId: "VN-1005",
      code: "E-CONN-TIMEOUT",
      message: "Терминал не отвечает более 6 часов",
      occurredAt: new Date(Math.min(until.getTime(), Date.now() - 6 * 60 * 60 * 1000)),
    },
  ].filter((e) => e.occurredAt >= since && e.occurredAt <= until);
}
