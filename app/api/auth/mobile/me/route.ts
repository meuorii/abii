import { privateJson } from "@/lib/auth/admin-http";
import { getMobileUser } from "@/lib/auth/mobile-session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await getMobileUser(request);
    if (!user) return privateJson({ message: "Please sign in again." }, 401);
    return privateJson({ user: { name: user.name, email: user.email } });
  } catch {
    return privateJson({ message: "We couldn't load your account. Please try again." }, 503);
  }
}
