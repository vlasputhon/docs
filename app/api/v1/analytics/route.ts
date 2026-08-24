import { NextRequest } from "next/server";
import { getAnalyticsSummary, getRevenueSeries } from "@/lib/analytics/service";
import { withApiErrorHandling } from "@/lib/api/response";
import type { PeriodKey } from "@/lib/time";

const VALID_PERIODS: PeriodKey[] = ["today", "yesterday", "week", "month", "year"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const machineId = params.get("machineId") ?? undefined;
  const rawPeriod = params.get("period");
  const period = (
    VALID_PERIODS.includes(rawPeriod as PeriodKey) ? rawPeriod : "today"
  ) as PeriodKey;

  return withApiErrorHandling(async () => {
    const [summary, series] = await Promise.all([
      getAnalyticsSummary({ period, machineId }),
      getRevenueSeries({ period, machineId }),
    ]);
    return { summary, series };
  });
}
