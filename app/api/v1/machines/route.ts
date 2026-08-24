import { NextRequest } from "next/server";
import { listMachines, createMachine, type MachineFilter } from "@/lib/machines/service";
import { createMachineSchema } from "@/lib/validation/machine";
import { apiError, withApiErrorHandling } from "@/lib/api/response";

const VALID_FILTERS: MachineFilter[] = ["all", "ok", "warning", "error", "unknown"];

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status") ?? "all";
  const filter = (
    VALID_FILTERS.includes(status as MachineFilter) ? status : "all"
  ) as MachineFilter;
  return withApiErrorHandling(() => listMachines(filter));
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createMachineSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Некорректный запрос", 400);
  }
  return withApiErrorHandling(() => createMachine(parsed.data));
}
