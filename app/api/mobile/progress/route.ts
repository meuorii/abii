import { mobileRead } from "@/lib/auth/mobile-http";
import { loadStudyCalendar } from "@/lib/progress/analytics";
import { getSubjectMastery } from "@/lib/quiz/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return mobileRead(request, async user => {
    const [mastery, calendar] = await Promise.all([getSubjectMastery(user._id), loadStudyCalendar(user._id)]);
    return { progress: mastery.overall.progress, typeMastery: mastery.allByType, calendar };
  });
}
