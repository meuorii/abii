import { mobileRead } from "@/lib/auth/mobile-http";
import { loadProgressPayload } from "@/lib/progress/dashboard";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return mobileRead(request, loadProgressPayload);
}
