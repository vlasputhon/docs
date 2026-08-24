import { getMachineDetail } from "@/lib/machines/service";
import { apiError, apiSuccess } from "@/lib/api/response";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const machine = await getMachineDetail(id);
  if (!machine) return apiError("Автомат не найден", 404);
  return apiSuccess(machine);
}
