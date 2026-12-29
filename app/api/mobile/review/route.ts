import { mobileRead } from "@/lib/auth/mobile-http";
import { normalizeStudyTimezone } from "@/lib/badges/study-day";
import { loadPractice } from "@/lib/review/practice";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return mobileRead(request, user => loadPractice(user._id, normalizeStudyTimezone(user.settings?.studyTimezone)));
}
