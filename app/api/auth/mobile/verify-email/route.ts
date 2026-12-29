import { verifyLearnerEmail } from "@/lib/auth/flows/verification";
import { mobileAuthPost, readBody } from "@/lib/auth/mobile-http";
import { createMobileSession } from "@/lib/auth/mobile-session";
import { observeSecurity } from "@/lib/auth/security-evidence";
import { readPendingTicket } from "@/lib/auth/tickets";
import { User } from "@/models/User";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return mobileAuthPost(request, async () => {
    const { ticket, code } = await readBody(request);
    const userId = await readPendingTicket(typeof ticket === "string" ? ticket : undefined);
    if (!userId) return { status: 401, body: { message: "Your verification session expired. Please sign in again." } };
    const verified = await verifyLearnerEmail(userId, typeof code === "string" ? code : "");
    if ("failure" in verified) return verified.failure;
    const token = await createMobileSession(userId, verified.sessionVersion);
    observeSecurity({ kind: "email-login", learnerId: userId, operation: "first-verification" });
    const user = await User.findById(userId).select("name email").lean();
    return { status: 200, body: { token, user: { name: user!.name, email: user!.email } } };
  });
}
