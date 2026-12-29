import { requestRecovery } from "@/lib/auth/flows/recovery";
import { mobileAuthPost } from "@/lib/auth/mobile-http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return mobileAuthPost(request, () => requestRecovery(request));
}
