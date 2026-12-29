import { mobileRead } from "@/lib/auth/mobile-http";
import { loadDashboardReview } from "@/lib/dashboard/review-data";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return mobileRead(request, async user => ({ review: await loadDashboardReview(user._id) }));
}
