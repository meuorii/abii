import "server-only";
import { after } from "next/server";
import { consumeChallenge, deliverChallenge } from "@/lib/auth/challenges";
import { rateAllowed, rateAllowedByTrustedIp } from "@/lib/auth/http";
import { sendVerificationEmail } from "@/lib/email/brevo";
import { connectToDatabase } from "@/lib/mongodb";
import { notifyAccountSecurityChange } from "@/lib/notifications/producers";
import { AuthChallenge } from "@/models/AuthChallenge";
import { activeOrdinaryAccount, User } from "@/models/User";
import { reply, tooMany, type FlowResult } from "./result";

/** Marks the email verified. The caller then creates its own kind of session. */
export async function verifyLearnerEmail(userId: string, code: string): Promise<{ failure: FlowResult } | { sessionVersion: number }> {
  if (!(await rateAllowed("verify", userId, 10, 60 * 60_000))) return { failure: tooMany() };
  await connectToDatabase();
  const signInAgain = () => ({ failure: reply(401, { message: "Please sign in again." }) });
  const account = await User.findOne({ _id: userId, ...activeOrdinaryAccount }).select("emailVerifiedAt sessionVersion");
  if (!account || account.emailVerifiedAt instanceof Date) return signInAgain();
  if (!/^\d{6}$/.test(code) || !(await consumeChallenge(userId, "email_verification", code))) return { failure: reply(400, { message: "The verification code is incorrect or expired. Request a new one if needed." }) };
  const verified = await User.findOneAndUpdate({ _id: userId, emailVerifiedAt: null, ...activeOrdinaryAccount }, { $set: { emailVerifiedAt: new Date() } }, { new: true }).select("_id").lean();
  if (!verified) return signInAgain();
  after(async () => { await notifyAccountSecurityChange(String(verified._id), "email_verified", "first-verification"); });
  await AuthChallenge.deleteMany({ userId, purpose: "email_verification" });
  return { sessionVersion: account.sessionVersion ?? 0 };
}

export async function resendVerification(request: Request, userId: string, issueTicket: (userId: string) => Promise<void>): Promise<FlowResult> {
  await connectToDatabase();
  const user = await User.findOne({ _id: userId, ...activeOrdinaryAccount }).select("name email emailVerifiedAt");
  if (!user) return reply(401, { message: "Please sign in again." });
  if (user.emailVerifiedAt instanceof Date) return reply(409, { message: "This account is already verified." });
  if (!(await rateAllowed("verify-send", user.email, 5, 60 * 60_000))) return tooMany();
  if (!(await rateAllowedByTrustedIp(request, "verify-ip", 20, 60 * 60_000))) return tooMany();
  const prior = await AuthChallenge.findOne({ userId, purpose: "email_verification" }).select("resendAvailableAt").lean() as unknown as { resendAvailableAt: Date } | null;
  if (prior && prior.resendAvailableAt > new Date()) return reply(429, { message: "Please wait before requesting another code.", retryAfter: Math.ceil((prior.resendAvailableAt.getTime() - Date.now()) / 1000) });
  await issueTicket(userId);
  const ok = await deliverChallenge(userId, "email_verification", code => sendVerificationEmail(user.email, user.name, code, "existing_account"));
  return reply(ok ? 200 : 503, { message: ok ? "A new verification code has been sent." : "We couldn't send your email. Please try again shortly." });
}
