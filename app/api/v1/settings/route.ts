import { getAllSettings } from "@/lib/settings/service";
import { withApiErrorHandling } from "@/lib/api/response";

export async function GET() {
  return withApiErrorHandling(() => getAllSettings());
}
