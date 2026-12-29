import { mobileRead } from "@/lib/auth/mobile-http";
import { loadReviewSetup } from "@/lib/review/setup";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return mobileRead(request, async user => {
    const { loadFailed, ...setup } = await loadReviewSetup(user._id);
    if (loadFailed) throw new Error("Review setup could not be loaded.");
    return setup;
  });
}
