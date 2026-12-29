import { mobileRead } from "@/lib/auth/mobile-http";
import { User } from "@/models/User";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return mobileRead(request, async user => {
    const account = await User.findById(user._id).select("settings").lean();
    return {
      profile: { name: user.name, email: user.email, createdAt: user.createdAt, profileImage: user.profileImage ?? null },
      settings: {
        targetSubjects: account?.settings?.targetSubjects, defaultLandingPage: account?.settings?.defaultLandingPage,
        subjectLayout: account?.settings?.subjectLayout, studyTimezone: account?.settings?.studyTimezone,
      },
    };
  });
}
