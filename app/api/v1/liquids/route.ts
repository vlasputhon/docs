import { NextRequest } from "next/server";
import { listLiquids, listContainers } from "@/lib/liquids/service";
import { withApiErrorHandling } from "@/lib/api/response";

export async function GET(request: NextRequest) {
  const machineId = request.nextUrl.searchParams.get("machineId") ?? undefined;
  return withApiErrorHandling(async () => {
    const [liquids, containers] = await Promise.all([listLiquids(), listContainers(machineId)]);
    return { liquids, containers };
  });
}
