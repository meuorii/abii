import "server-only";
import bcrypt from "bcryptjs";
import { adminEmailReserved } from "@/lib/auth/admin-identity";
import { deliverChallenge } from "@/lib/auth/challenges";
import { rateAllowed, rateAllowedByTrustedIp } from "@/lib/auth/http";
import { validateConsent, validateRegistration } from "@/lib/auth/validation";
import { sendVerificationEmail } from "@/lib/email/brevo";
import { TERMS_VERSION } from "@/lib/legal";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { reply, tooMany, type FlowResult } from "./result";

const unavailable = "We couldn't create your account with those details. Try signing in or use another email.";

export async function registerLearner(request: Request, issueTicket: (userId: string) => Promise<void>): Promise<FlowResult> {
  let body: unknown;
  try { body = await request.json(); } catch { return reply(400, { message: "Please check the form and try again." }); }
  if (!body || typeof body !== "object") return reply(400, { message: "Please check the form and try again." });
  const data = body as Record<string, unknown>;
  if (typeof data.name !== "string" || typeof data.email !== "string" || typeof data.password !== "string") {
    return reply(400, { message: "Please enter your name, email, and password." });
  }
  const { errors, values } = validateRegistration({ name: data.name, email: data.email, password: data.password });
  const consent = validateConsent(data);
  const allErrors = { ...errors, ...consent.errors };
  if (Object.keys(allErrors).length) return reply(400, { message: "Please check the highlighted fields.", errors: allErrors });
  if (!(await rateAllowed("register", values.email, 5, 60 * 60_000))) return tooMany();
  if (!(await rateAllowedByTrustedIp(request, "register-ip", 20, 60 * 60_000))) return tooMany();

  let createdUser: { id: string; name: string } | null = null;
  try {
    await connectToDatabase();
    const passwordHash = await bcrypt.hash(values.password, 12);
    const existing = await User.exists({ email: values.email }) || await adminEmailReserved(values.email);
    if (existing) return reply(409, { message: unavailable });
    const user = await User.create({
      name: values.name,
      email: values.email,
      passwordHash,
      profileImage: null,
      profileImagePublicId: null,
      ageGroup: consent.values.ageGroup,
      guardianConfirmed: consent.values.guardianConfirmed,
      termsAcceptedAt: new Date(),
      termsVersion: TERMS_VERSION,
    });
    createdUser = { id: user.id, name: user.name };
    const delivered = await deliverChallenge(user.id, "email_verification", code => sendVerificationEmail(values.email, user.name, code, "registration"));
    await issueTicket(user.id);
    if (!delivered) return reply(503, { code: "EMAIL_VERIFICATION_REQUIRED", message: "Your account was created. Sign in to request a new verification code." });
    return reply(201, { code: "EMAIL_VERIFICATION_REQUIRED", message: "Check your inbox. We've sent your verification code." });
  } catch (error) {
    if (createdUser) {
      await issueTicket(createdUser.id).catch(() => undefined);
      return reply(503, { code: "EMAIL_VERIFICATION_REQUIRED", message: "Your account was created, but we couldn't send the code yet. Sign in to request another code." });
    }
    // A unique index also handles simultaneous registrations safely.
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) return reply(409, { message: unavailable });
    return reply(500, { message: "We couldn't create your account right now. Please try again." });
  }
}
