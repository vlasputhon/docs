import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getPeriodRange, type PeriodKey } from "@/lib/time";
import { withApiErrorHandling } from "@/lib/api/response";

const VALID_PERIODS: PeriodKey[] = ["today", "yesterday", "week", "month", "year"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const machineId = params.get("machineId") ?? undefined;
  const rawPeriod = params.get("period");
  const period = VALID_PERIODS.includes(rawPeriod as PeriodKey) ? (rawPeriod as PeriodKey) : null;
  const limit = Math.min(Number(params.get("limit") ?? 50) || 50, 200);
  const cursor = params.get("cursor") ?? undefined;

  return withApiErrorHandling(() =>
    prisma.transaction.findMany({
      where: {
        ...(machineId ? { machineId } : {}),
        ...(period
          ? { occurredAt: { gte: getPeriodRange(period).start, lt: getPeriodRange(period).end } }
          : {}),
      },
      orderBy: { occurredAt: "desc" },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    }),
  );
}
