import bcrypt from "bcryptjs";
import { adminEmailReserved } from "@/lib/auth/admin-identity";
import { privateJson } from "@/lib/auth/admin-http";
import { deliverChallenge } from "@/lib/auth/challenges";
import { rateAllowed, rateAllowedByTrustedIp, validOrigin } from "@/lib/auth/http";
import { createMobileSession } from "@/lib/auth/mobile-session";
import { observeSecurity } from "@/lib/auth/security-evidence";
import { issuePendingTicket } from "@/lib/auth/tickets";
import { validateLogin } from "@/lib/auth/validation";
import { sendVerificationEmail } from "@/lib/email/brevo";
import { connectToDatabase } from "@/lib/mongodb";
import { activeOrdinaryAccount, User } from "@/models/User";

export const runtime = "nodejs";
const dummyPasswordHash = "$2b$12$HUdxSbGT.hyi71fJSD2hr.uO9XngNUp.lzcO4cJUDKgl/Zzw8KCVu";
const incorrect = "Email or password is incorrect. Please try again.";

export async function POST(request: Request) {
  if (!validOrigin(request)) return privateJson({ message: "Invalid request origin." }, 403);
  let body: unknown;
  try { body = await request.json(); } catch { return privateJson({ message: "Please check your email and password." }, 400); }
  const data = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (typeof data.email !== "string" || typeof data.password !== "string") return privateJson({ message: "Please enter your email and password." }, 400);
  const { errors, values } = validateLogin({ email: data.email, password: data.password });
  if (Object.keys(errors).length) return privateJson({ message: "Please check your email and password.", errors }, 400);
  try {
    // Same scopes as web login, so a phone cannot be used to get extra attempts.
    if (!(await rateAllowed("login", values.email, 10, 60 * 60_000))) return privateJson({ message: "Too many attempts. Please wait and try again." }, 429);
    if (!(await rateAllowedByTrustedIp(request, "login-ip", 30, 60 * 60_000))) return privateJson({ message: "Too many attempts. Please wait and try again." }, 429);

    await connectToDatabase();
    // Admin accounts cannot sign in on mobile.
    const reserved = await adminEmailReserved(values.email);
    const user = reserved ? null : await User.findOne({ email: values.email, ...activeOrdinaryAccount }).read("primary").select("+passwordHash");
    const matches = await bcrypt.compare(values.password, user?.passwordHash ?? dummyPasswordHash);
    if (!user || !matches) {
      observeSecurity({ kind: "learner-login-denied" });
      return privateJson({ message: incorrect }, 401);
    }
    if (!(user.emailVerifiedAt instanceof Date)) {
      // The password was correct: hand out a verification ticket, never a session.
      const ticket = await issuePendingTicket(user.id);
      let delivered = false;
      try {
        delivered = await deliverChallenge(user.id, "email_verification", code => sendVerificationEmail(user.email, user.name, code, "existing_account"));
      } catch {
        delivered = false;
      }
      return privateJson({ code: "EMAIL_VERIFICATION_REQUIRED", message: "Verify your email to continue. You can do this on the Abii website for now.", ticket, deliveryStatus: delivered ? "sent" : "unavailable" }, 403);
    }
    const token = await createMobileSession(user.id, user.sessionVersion ?? 0);
    observeSecurity({ kind: "learner-login", learnerId: user.id });
    return privateJson({ token, user: { name: user.name, email: user.email } });
  } catch {
    return privateJson({ message: "We couldn't sign you in right now. Please try again." }, 503);
  }
}
