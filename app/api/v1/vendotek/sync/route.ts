import { syncVendotek } from "@/lib/vendotek/service";
import { withApiErrorHandling } from "@/lib/api/response";

export async function POST() {
  return withApiErrorHandling(() => syncVendotek(30));
}
